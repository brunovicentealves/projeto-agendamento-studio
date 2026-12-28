import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap, tap } from 'rxjs';
import { Agendamento } from '../../models/agendamento.model';
import { AgendamentoService } from '../../services/agendamento.service';
import { TelaService } from '../../shared/tela.service';
import { HORARIO_ABERTURA, HORARIO_FECHAMENTO, dataIso } from '../cadastro-agendamento/agendamento.validators';
import {
  Bloco, ItemDoDia, Periodo, Visao, horasDoDia, lerData, linhaDoDia, mesmoMes, navegar, periodoVisivel, porDia,
  posicionar, proximoHorario
} from './calendario.util';

const DIAS_DA_SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const VISOES: readonly { visao: Visao; rotulo: string }[] = [
  { visao: 'dia', rotulo: 'Dia' }, { visao: 'semana', rotulo: 'Semana' }, { visao: 'mes', rotulo: 'Mês' }
];
/** Na visão de mês, cada dia lista até este número de agendamentos e resume o resto em "+N". */
const ITENS_POR_DIA_NO_MES = 3;

/**
 * "Minha agenda": agendamentos feitos pelo usuário logado, em dia (lista com os horários livres),
 * semana (grade por hora) ou mês. No computador abre na semana; no celular, no dia.
 * Cada troca de período busca na API só os dias visíveis; uma busca nova cancela a anterior.
 * Abre na data de ?data=AAAA-MM-DD (vindo do cadastro) ou em hoje; ?visao=mes abre no mês.
 */
@Component({
  standalone: false,
  selector: 'app-calendario',
  template: `
    <div class="container-fluid container-xl mt-4 mb-5 agenda">
      <div class="card border-0 shadow-sm p-3 p-md-4">
        <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
          <div>
            <h1 class="h2 mb-0 titulo-da-tela">Minha agenda</h1>
            <span class="text-muted" id="titulo-periodo" aria-live="polite">{{ titulo() }}</span>
          </div>

          <div class="agenda-controles">
            <div class="btn-group" role="group" aria-label="Navegar">
              <button type="button" class="btn btn-outline-primary" (click)="anterior()" aria-label="Anterior">
                <i class="bi bi-chevron-left" aria-hidden="true"></i>
              </button>
              <button type="button" class="btn btn-outline-primary" (click)="hoje()">Hoje</button>
              <button type="button" class="btn btn-outline-primary" (click)="proximo()" aria-label="Próximo">
                <i class="bi bi-chevron-right" aria-hidden="true"></i>
              </button>
            </div>
            <div class="btn-group" role="group" aria-label="Visão">
              <button type="button" *ngFor="let opcao of visoes" class="btn" [class.btn-primary]="visao() === opcao.visao"
                      [class.btn-outline-primary]="visao() !== opcao.visao" [attr.aria-pressed]="visao() === opcao.visao"
                      (click)="mudarVisao(opcao.visao)">{{ opcao.rotulo }}</button>
            </div>
            <a class="btn btn-primary d-none d-lg-inline-block" routerLink="/agendamentos/novo"><i class="bi bi-calendar-plus me-1" aria-hidden="true"></i> Agendar</a>
          </div>
        </div>

        <div *ngIf="erro()" class="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{{ erro() }}</span>
          <button type="button" class="btn btn-outline-danger btn-sm" (click)="recarregar()">Tentar de novo</button>
        </div>
        <div *ngIf="carregando()" class="text-muted small mb-2">
          <span class="spinner-border spinner-border-sm me-1"></span> Carregando agenda...
        </div>
        <div *ngIf="vazio()" class="alert alert-light border text-center mb-3">
          {{ visao() === 'dia' ? 'Nenhum agendamento seu neste dia.' : 'Nenhum agendamento seu neste período.' }}
        </div>

        <!-- ===== Dia: faixa da semana e a lista do dia, com os horários livres ===== -->
        <ng-container *ngIf="visao() === 'dia'">
          <div class="agenda-faixa" role="group" aria-label="Dias da semana">
            <button type="button" *ngFor="let dia of periodo().dias; let i = index" class="agenda-faixa-dia"
                    [class.selecionado]="dia === referencia()" [attr.data-dia]="dia"
                    [attr.aria-pressed]="dia === referencia()" [attr.aria-current]="dia === diaDeHoje ? 'date' : null"
                    [attr.aria-label]="descricaoDoDia(dia)" (click)="referencia.set(dia)">
              <span>{{ nomesDosDias[i] }}</span>
              <strong>{{ dia.slice(8) }}</strong>
              <span class="agenda-faixa-total">{{ ativosNoDia(dia) || '' }}</span>
            </button>
          </div>
          <ol class="agenda-lista" [class.opacity-50]="carregando()">
            <li *ngFor="let item of itensDoDia()">
              <span class="agenda-lista-hora">{{ item.inicio }}</span>
              <button type="button" *ngIf="item.agendamento as agendamento; else livre" class="agenda-lista-item"
                      [class.agenda-cancelado]="agendamento.status === 'CANCELADO'" (click)="abrir(agendamento)">
                <strong class="d-block">{{ agendamento.clienteNome }}</strong>
                {{ nomesDosProcedimentos(agendamento) }}, até {{ item.fim }}
                <span *ngIf="agendamento.status === 'CANCELADO'" class="visually-hidden">(cancelado)</span>
              </button>
              <ng-template #livre>
                <a class="agenda-livre" routerLink="/agendamentos/novo"
                   [queryParams]="{ data: referencia(), horario: item.inicio }">
                  Livre até {{ item.fim }}
                  <span class="visually-hidden">, agendar neste horário</span>
                  <i class="bi bi-plus-lg" aria-hidden="true"></i>
                </a>
              </ng-template>
            </li>
          </ol>
        </ng-container>

        <!-- ===== Semana: colunas por dia, linhas por hora ===== -->
        <div *ngIf="visao() === 'semana'" class="agenda-semana" [class.opacity-50]="carregando()">
          <div class="agenda-cabecalho"></div>
          <div *ngFor="let dia of periodo().dias; let i = index" class="agenda-cabecalho text-center"
               [class.agenda-hoje]="dia === diaDeHoje">
            <small class="text-muted d-block">{{ nomesDosDias[i] }}</small>
            <strong>{{ dia.slice(8) }}</strong>
          </div>

          <div class="agenda-horas">
            <div *ngFor="let hora of horas" class="agenda-hora">{{ hora }}</div>
          </div>
          <div *ngFor="let dia of periodo().dias" class="agenda-dia" [attr.data-dia]="dia">
            <button type="button" *ngFor="let bloco of blocosPorDia().get(dia) ?? []"
                    class="agenda-bloco" [class.agenda-cancelado]="bloco.agendamento.status === 'CANCELADO'"
                    [style.top.%]="bloco.topo" [style.height.%]="bloco.altura"
                    [style.left.%]="(bloco.coluna / bloco.totalColunas) * 100"
                    [style.width.%]="100 / bloco.totalColunas"
                    [title]="bloco.agendamento.horarioInicio + ' ' + bloco.agendamento.clienteNome"
                    (click)="abrir(bloco.agendamento)">
              <strong>{{ bloco.agendamento.horarioInicio }}</strong> {{ bloco.agendamento.clienteNome }}
              <span class="d-block text-truncate opacity-75">{{ nomesDosProcedimentos(bloco.agendamento) }}</span>
            </button>
          </div>
        </div>

        <!-- ===== Mês: grade de dias com lista curta ===== -->
        <div *ngIf="visao() === 'mes'" class="agenda-mes" [class.opacity-50]="carregando()">
          <div *ngFor="let nome of nomesDosDias" class="agenda-cabecalho text-center"><small class="text-muted">{{ nome }}</small></div>
          <div *ngFor="let dia of periodo().dias" class="agenda-celula" [attr.data-dia]="dia"
               [class.agenda-fora]="!mesmoMes(dia, referencia())" [class.agenda-hoje]="dia === diaDeHoje">
            <div class="d-flex justify-content-between align-items-center mb-1">
              <button type="button" class="agenda-numero" [attr.aria-label]="descricaoDoDia(dia)" (click)="abrirDia(dia)">{{ dia.slice(8) }}</button>
              <span *ngIf="(agendamentosPorDia().get(dia)?.length ?? 0) > 0" class="badge rounded-pill text-bg-primary">
                {{ agendamentosPorDia().get(dia)?.length }}
              </span>
            </div>
            <button type="button" *ngFor="let agendamento of (agendamentosPorDia().get(dia) ?? []).slice(0, itensPorDia)"
                    class="agenda-item text-truncate" [class.agenda-cancelado]="agendamento.status === 'CANCELADO'"
                    (click)="abrir(agendamento)">
              {{ agendamento.horarioInicio }} {{ agendamento.clienteNome }}
            </button>
            <button type="button" *ngIf="(agendamentosPorDia().get(dia)?.length ?? 0) > itensPorDia"
                    class="agenda-mais btn btn-link btn-sm p-0 small" (click)="abrirDia(dia)">
              +{{ (agendamentosPorDia().get(dia)?.length ?? 0) - itensPorDia }} mais
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== Detalhes do agendamento ===== -->
    <ng-container *ngIf="selecionado() as agendamento">
      <div class="modal d-block" appDialogo aria-labelledby="detalhe-titulo" (fecharDialogo)="fechar()" (click)="fechar()">
        <div class="modal-dialog modal-dialog-centered modal-folha" (click)="$event.stopPropagation()">
          <div class="modal-content">
            <div class="modal-header">
              <h2 class="h5 modal-title" id="detalhe-titulo">{{ agendamento.clienteNome }}</h2>
              <button type="button" class="btn-close" aria-label="Fechar" (click)="fechar()"></button>
            </div>
            <div class="modal-body">
              <p class="mb-2">
                <i class="bi bi-calendar-event me-1"></i> {{ dataPorExtenso(agendamento.data) }},
                das <strong>{{ agendamento.horarioInicio }}</strong> às <strong>{{ agendamento.horarioFim }}</strong>
                <span class="ms-2 badge" [ngClass]="classeDoStatus(agendamento.status)">{{ agendamento.status }}</span>
              </p>
              <ul class="list-group mb-3">
                <li *ngFor="let procedimento of agendamento.procedimentos" class="list-group-item d-flex justify-content-between">
                  <span>{{ procedimento.nome }} <small class="text-muted">({{ procedimento.duracaoMinutos | duracao }})</small></span>
                  <span>{{ procedimento.valor | moeda }}</span>
                </li>
              </ul>
              <div class="d-flex justify-content-between fw-semibold">
                <span>Total ({{ agendamento.duracaoTotalMinutos | duracao }})</span>
                <span id="detalhe-valor">{{ agendamento.valorTotal | moeda }}</span>
              </div>
              <p *ngIf="agendamento.status === 'CANCELADO' && agendamento.dataCancelamento" id="detalhe-cancelamento"
                 class="small text-danger mt-3 mb-0">
                <i class="bi bi-x-circle me-1"></i> Cancelado em {{ dataHora(agendamento.dataCancelamento) }}<ng-container
                  *ngIf="agendamento.canceladoPor"> por {{ agendamento.canceladoPor }}</ng-container>
              </p>
              <div *ngIf="confirmandoCancelamento()" id="confirmar-cancelamento" class="alert alert-warning mt-3 mb-0">
                Cancelar este agendamento? Ele não será apagado: fica no histórico com o status CANCELADO.
              </div>
              <div *ngIf="erroCancelamento()" id="erro-cancelamento" role="alert" class="alert alert-danger mt-3 mb-0">
                {{ erroCancelamento() }}
              </div>
            </div>
            <div class="modal-footer">
              <ng-container *ngIf="!confirmandoCancelamento(); else botoesConfirmacao">
                <button type="button" id="botao-cancelar" *ngIf="podeCancelar(agendamento)"
                        class="btn btn-outline-danger me-auto" (click)="pedirCancelamento()">
                  <i class="bi bi-x-circle me-1"></i> Cancelar agendamento
                </button>
                <button type="button" class="btn btn-secondary" (click)="fechar()">Fechar</button>
              </ng-container>
              <ng-template #botoesConfirmacao>
                <button type="button" class="btn btn-secondary" [disabled]="cancelando()"
                        (click)="desistirDoCancelamento()">Voltar</button>
                <button type="button" id="botao-confirmar-cancelamento" class="btn btn-danger" [disabled]="cancelando()"
                        (click)="confirmarCancelamento(agendamento)">
                  <span *ngIf="cancelando()" class="spinner-border spinner-border-sm me-1"></span>
                  Sim, cancelar
                </button>
              </ng-template>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-backdrop show"></div>
    </ng-container>
  `
})
export class CalendarioComponent implements OnInit {
  private readonly agendamentoService = inject(AgendamentoService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly nomesDosDias = DIAS_DA_SEMANA;
  readonly horas = horasDoDia();
  readonly itensPorDia = ITENS_POR_DIA_NO_MES;
  readonly mesmoMes = mesmoMes;
  readonly diaDeHoje = dataIso(new Date());

  /** A semana inteira não cabe no celular: lá a agenda abre no dia. */
  private readonly visaoPadrao: Visao = inject(TelaService).celular() ? 'dia' : 'semana';
  readonly visoes = VISOES;
  readonly visao = signal<Visao>(this.visaoPadrao);
  /** Dia de referência: ele, a semana ou o mês que o contém é o que aparece. */
  readonly referencia = signal(this.diaDeHoje);
  readonly periodo = computed<Periodo>(() => periodoVisivel(this.referencia(), this.visao()));

  readonly agendamentos = signal<Agendamento[]>([]);
  readonly carregando = signal(false);
  readonly erro = signal('');
  readonly selecionado = signal<Agendamento | null>(null);
  readonly confirmandoCancelamento = signal(false);
  readonly cancelando = signal(false);
  readonly erroCancelamento = signal('');

  readonly agendamentosPorDia = computed(() => porDia(this.agendamentos()));
  readonly blocosPorDia = computed(() => {
    const blocos = new Map<string, Bloco[]>();
    this.agendamentosPorDia().forEach((lista, dia) => blocos.set(dia, posicionar(lista)));
    return blocos;
  });
  readonly doDia = computed(() => this.agendamentosPorDia().get(this.referencia()) ?? []);
  readonly itensDoDia = computed<ItemDoDia[]>(() =>
    this.carregando() || this.erro() ? [] : linhaDoDia(this.doDia(), this.livreDesde(this.referencia())));
  readonly vazio = computed(() => !this.carregando() && !this.erro()
    && (this.visao() === 'dia' ? this.doDia() : this.agendamentos()).length === 0);
  readonly titulo = computed(() => this.tituloDoPeriodo());

  private readonly buscas = new Subject<Periodo>();

  ngOnInit(): void {
    this.buscas.pipe(
      tap(() => {
        this.carregando.set(true);
        this.erro.set('');
      }),
      // período novo cancela a busca anterior: a tela nunca mostra dados de um período velho
      switchMap(periodo => this.agendamentoService.meusAgendamentos(periodo.inicio, periodo.fim).pipe(
        catchError((erro: HttpErrorResponse) => {
          this.erro.set(mensagemDeCarregamento(erro));
          return of([] as Agendamento[]);
        })
      )),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(agendamentos => {
      this.agendamentos.set(agendamentos);
      this.carregando.set(false);
    });

    const parametros = this.route.snapshot.queryParamMap;
    const data = parametros.get('data');
    if (data && /^\d{4}-\d{2}-\d{2}$/.test(data)) {
      this.referencia.set(data);
    }
    if (parametros.get('visao') === 'mes') {
      this.visao.set('mes');
    }
    this.recarregar();
  }

  recarregar(): void {
    this.buscas.next(this.periodo());
  }

  anterior(): void {
    this.irPara(navegar(this.referencia(), this.visao(), -1));
  }

  proximo(): void {
    this.irPara(navegar(this.referencia(), this.visao(), 1));
  }

  hoje(): void {
    this.irPara(this.diaDeHoje);
  }

  mudarVisao(visao: Visao): void {
    if (visao !== this.visao()) {
      const antes = this.periodo().inicio + this.periodo().fim;
      this.visao.set(visao);
      if (antes !== this.periodo().inicio + this.periodo().fim) {
        this.recarregar(); // dia e semana mostram o mesmo período: não busca de novo
      }
    }
  }

  /** Da visão de mês, clicar no dia abre a semana dele (no celular, o próprio dia). */
  abrirDia(dia: string): void {
    this.visao.set(this.visaoPadrao);
    this.irPara(dia);
  }

  abrir(agendamento: Agendamento): void {
    this.limparCancelamento();
    this.selecionado.set(agendamento);
  }

  fechar(): void {
    if (this.cancelando()) {
      return; // não fecha no meio da chamada à API
    }
    this.limparCancelamento();
    this.selecionado.set(null);
  }

  /** Só AGENDADO e só até o dia do agendamento (inclusive), a mesma regra do backend. */
  podeCancelar(agendamento: Agendamento): boolean {
    return agendamento.status === 'AGENDADO' && agendamento.data >= this.diaDeHoje;
  }

  /** Primeiro clique em "Cancelar agendamento": só pede confirmação. */
  pedirCancelamento(): void {
    this.erroCancelamento.set('');
    this.confirmandoCancelamento.set(true);
  }

  desistirDoCancelamento(): void {
    this.confirmandoCancelamento.set(false);
  }

  /** Cancela na API (não exclui) e atualiza o agendamento na tela: o selo muda para CANCELADO. */
  confirmarCancelamento(agendamento: Agendamento): void {
    this.cancelando.set(true);
    this.erroCancelamento.set('');
    this.agendamentoService.cancelar(agendamento.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: cancelado => {
          this.agendamentos.update(lista => lista.map(a => a.id === cancelado.id ? cancelado : a));
          this.selecionado.set(cancelado);
          this.cancelando.set(false);
          this.confirmandoCancelamento.set(false);
        },
        error: (erro: HttpErrorResponse) => {
          this.erroCancelamento.set(mensagemDeCancelamento(erro));
          this.cancelando.set(false);
          this.confirmandoCancelamento.set(false);
        }
      });
  }

  nomesDosProcedimentos(agendamento: Agendamento): string {
    return agendamento.procedimentos.map(p => p.nome).join(', ');
  }

  /** Quantos agendamentos não cancelados há no dia. */
  ativosNoDia(dia: string): number {
    return (this.agendamentosPorDia().get(dia) ?? []).filter(a => a.status !== 'CANCELADO').length;
  }

  /** Para leitor de tela: "Seg, 28 de dezembro de 2026, 3 agendamentos". */
  descricaoDoDia(dia: string): string {
    const total = this.ativosNoDia(dia);
    return `${this.dataPorExtenso(dia)}, ${total} ${total === 1 ? 'agendamento' : 'agendamentos'}`;
  }

  dataPorExtenso(iso: string): string {
    const data = lerData(iso);
    return `${DIAS_DA_SEMANA[(data.getDay() + 6) % 7]}, ${data.getDate()} de ${MESES[data.getMonth()]} de ${data.getFullYear()}`;
  }

  classeDoStatus(status: Agendamento['status']): string {
    return { AGENDADO: 'text-bg-primary', CONCLUIDO: 'text-bg-success', CANCELADO: 'text-bg-danger' }[status];
  }

  /** "2026-12-18T13:27:00.123" -> "18/12/2026 às 13:27" */
  dataHora(iso: string): string {
    const [data, hora = ''] = iso.split('T');
    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano} às ${hora.slice(0, 5)}`;
  }

  /** Em dia que já passou nada fica livre; hoje, só de agora em diante. */
  private livreDesde(dia: string): string {
    if (dia === this.diaDeHoje) {
      return proximoHorario(new Date());
    }
    return dia < this.diaDeHoje ? HORARIO_FECHAMENTO : HORARIO_ABERTURA;
  }

  private limparCancelamento(): void {
    this.confirmandoCancelamento.set(false);
    this.erroCancelamento.set('');
  }

  private irPara(referencia: string): void {
    this.referencia.set(referencia);
    this.recarregar();
  }

  private tituloDoPeriodo(): string {
    if (this.visao() === 'dia') {
      const hoje = this.referencia() === this.diaDeHoje ? 'Hoje, ' : '';
      return hoje + this.dataPorExtenso(this.referencia());
    }
    if (this.visao() === 'mes') {
      const data = lerData(this.referencia());
      const mes = MESES[data.getMonth()];
      return `${mes.charAt(0).toUpperCase()}${mes.slice(1)} de ${data.getFullYear()}`;
    }
    const { inicio, fim } = this.periodo();
    const de = lerData(inicio);
    const ate = lerData(fim);
    const mesDoInicio = de.getMonth() === ate.getMonth() ? '' : ` de ${MESES[de.getMonth()]}`;
    const anoDoInicio = de.getFullYear() === ate.getFullYear() ? '' : ` de ${de.getFullYear()}`;
    return `${de.getDate()}${mesDoInicio}${anoDoInicio} a ${ate.getDate()} de ${MESES[ate.getMonth()]} de ${ate.getFullYear()}`;
  }
}

/** Mensagem para o usuário quando o cancelamento falha. */
export function mensagemDeCancelamento(erro: HttpErrorResponse): string {
  if (erro.status === 0) {
    return 'Não foi possível falar com o servidor de agendamento. Verifique a conexão e tente novamente.';
  }
  return erro.error?.mensagem || 'Não foi possível cancelar o agendamento. Tente novamente.';
}

/** Mensagem para o usuário quando a agenda não carrega. */
export function mensagemDeCarregamento(erro: HttpErrorResponse): string {
  if (erro.status === 0) {
    return 'Não foi possível falar com o servidor de agendamento. Verifique a conexão e tente novamente.';
  }
  if (erro.status === 503) {
    return erro.error?.mensagem || 'O serviço de agendamento está indisponível no momento. Tente novamente em instantes.';
  }
  return erro.error?.mensagem || 'Não foi possível carregar a agenda. Tente novamente.';
}
