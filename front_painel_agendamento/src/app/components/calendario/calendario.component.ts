import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap, tap } from 'rxjs';
import { Agendamento } from '../../models/agendamento.model';
import { AgendamentoService } from '../../services/agendamento.service';
import { dataIso } from '../cadastro-agendamento/agendamento.validators';
import {
  Bloco, Periodo, Visao, horasDoDia, lerData, mesmoMes, navegar, periodoVisivel, porDia, posicionar
} from './calendario.util';

const DIAS_DA_SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** Na visão de mês, cada dia lista até este número de agendamentos e resume o resto em "+N". */
const ITENS_POR_DIA_NO_MES = 3;

/**
 * "Minha agenda": agendamentos feitos pelo usuário logado, em semana (grade por hora) ou mês.
 * Cada troca de período busca na API só os dias visíveis; uma busca nova cancela a anterior.
 * Abre na data de ?data=AAAA-MM-DD (vindo do cadastro) ou em hoje; ?visao=mes abre no mês.
 */
@Component({
  standalone: false,
  selector: 'app-calendario',
  template: `
    <app-navbar></app-navbar>

    <div class="container-fluid container-xl mt-4 mb-5 agenda">
      <div class="card border-0 shadow-sm p-3 p-md-4">
        <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
          <div>
            <h2 class="mb-0">Minha agenda</h2>
            <span class="text-muted" id="titulo-periodo">{{ titulo() }}</span>
          </div>

          <div class="d-flex flex-wrap gap-2 align-items-center">
            <div class="btn-group" role="group" aria-label="Navegar">
              <button type="button" class="btn btn-outline-primary" (click)="anterior()" aria-label="Anterior">
                <i class="bi bi-chevron-left"></i>
              </button>
              <button type="button" class="btn btn-outline-primary" (click)="hoje()">Hoje</button>
              <button type="button" class="btn btn-outline-primary" (click)="proximo()" aria-label="Próximo">
                <i class="bi bi-chevron-right"></i>
              </button>
            </div>
            <div class="btn-group" role="group" aria-label="Visão">
              <button type="button" class="btn" [class.btn-primary]="visao() === 'semana'"
                      [class.btn-outline-primary]="visao() !== 'semana'" (click)="mudarVisao('semana')">Semana</button>
              <button type="button" class="btn" [class.btn-primary]="visao() === 'mes'"
                      [class.btn-outline-primary]="visao() !== 'mes'" (click)="mudarVisao('mes')">Mês</button>
            </div>
            <a class="btn btn-primary" routerLink="/agendamentos/novo"><i class="bi bi-calendar-plus me-1"></i> Agendar</a>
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
          Nenhum agendamento seu neste período.
        </div>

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
              <button type="button" class="btn btn-link btn-sm p-0 fw-semibold text-decoration-none text-body"
                      (click)="abrirSemana(dia)">{{ dia.slice(8) }}</button>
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
                    class="btn btn-link btn-sm p-0 small" (click)="abrirSemana(dia)">
              +{{ (agendamentosPorDia().get(dia)?.length ?? 0) - itensPorDia }} mais
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== Detalhes do agendamento ===== -->
    <ng-container *ngIf="selecionado() as agendamento">
      <div class="modal d-block" tabindex="-1" role="dialog" aria-modal="true" (click)="fechar()">
        <div class="modal-dialog modal-dialog-centered" (click)="$event.stopPropagation()">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">{{ agendamento.clienteNome }}</h5>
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
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="fechar()">Fechar</button>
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

  readonly visao = signal<Visao>('semana');
  /** Dia de referência: a semana ou o mês que o contém é o que aparece. */
  readonly referencia = signal(this.diaDeHoje);
  readonly periodo = computed<Periodo>(() => periodoVisivel(this.referencia(), this.visao()));

  readonly agendamentos = signal<Agendamento[]>([]);
  readonly carregando = signal(false);
  readonly erro = signal('');
  readonly selecionado = signal<Agendamento | null>(null);

  readonly agendamentosPorDia = computed(() => porDia(this.agendamentos()));
  readonly blocosPorDia = computed(() => {
    const blocos = new Map<string, Bloco[]>();
    this.agendamentosPorDia().forEach((lista, dia) => blocos.set(dia, posicionar(lista)));
    return blocos;
  });
  readonly vazio = computed(() => !this.carregando() && !this.erro() && this.agendamentos().length === 0);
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
      this.visao.set(visao);
      this.recarregar();
    }
  }

  /** Da visão de mês, clicar no dia abre a semana dele. */
  abrirSemana(dia: string): void {
    this.visao.set('semana');
    this.irPara(dia);
  }

  abrir(agendamento: Agendamento): void {
    this.selecionado.set(agendamento);
  }

  fechar(): void {
    this.selecionado.set(null);
  }

  nomesDosProcedimentos(agendamento: Agendamento): string {
    return agendamento.procedimentos.map(p => p.nome).join(', ');
  }

  dataPorExtenso(iso: string): string {
    const data = lerData(iso);
    return `${DIAS_DA_SEMANA[(data.getDay() + 6) % 7]}, ${data.getDate()} de ${MESES[data.getMonth()]} de ${data.getFullYear()}`;
  }

  classeDoStatus(status: Agendamento['status']): string {
    return { AGENDADO: 'text-bg-primary', CONCLUIDO: 'text-bg-success', CANCELADO: 'text-bg-secondary' }[status];
  }

  private irPara(referencia: string): void {
    this.referencia.set(referencia);
    this.recarregar();
  }

  private tituloDoPeriodo(): string {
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
