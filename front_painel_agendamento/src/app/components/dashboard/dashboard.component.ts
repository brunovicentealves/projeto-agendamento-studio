import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, forkJoin, of, switchMap, tap } from 'rxjs';
import { EstatisticaMensal, FaturamentoMensal } from '../../models/estatistica.model';
import { EstatisticaService } from '../../services/estatistica.service';
import { PontoDiario } from '../shared/grafico-barras-diario/grafico-barras-diario.component';
import { formatarMoeda } from '../../shared/formatadores';
import { nomeDoMes, opcoesDeMes, plural } from './dashboard.util';

/**
 * Dashboard: faturamento do mês do usuário logado (agendamentos que ele fez) e, de todo o salão,
 * total de cancelamentos e de procedimentos realizados, com um gráfico por dia de cada um. Abre no mês atual; o seletor lista os meses que têm agendamentos.
 * Cada troca de mês busca na API; uma busca nova cancela a anterior.
 */
@Component({
  standalone: false,
  selector: 'app-dashboard',
  template: `
    <div class="container mt-4 mb-5">
      <div class="card border-0 shadow-sm p-3 p-md-4">
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
          <div>
            <h1 class="h2 mb-0 titulo-da-tela">Dashboard</h1>
            <span class="text-muted">Resumo do salão em <span id="nome-mes">{{ nomeDoMesExibido() }}</span></span>
          </div>
          <div class="d-flex align-items-center gap-2">
            <label for="seletor-mes" class="form-label mb-0 text-nowrap">Mês</label>
            <select id="seletor-mes" class="form-select" [disabled]="opcoes().length === 0"
                    [ngModel]="estatistica()?.mes" (ngModelChange)="escolherMes($event)">
              <option *ngFor="let mes of opcoes()" [value]="mes">{{ nomeDoMes(mes) }}</option>
            </select>
          </div>
        </div>

        <div *ngIf="erro()" class="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{{ erro() }}</span>
          <button type="button" class="btn btn-outline-danger btn-sm" (click)="recarregar()">Tentar de novo</button>
        </div>
        <div *ngIf="carregando()" class="text-muted small mb-2">
          <span class="spinner-border spinner-border-sm me-1"></span> Carregando números do mês...
        </div>

        <ng-container *ngIf="estatistica() as dados">
          <div class="row g-3" [class.opacity-50]="carregando()">
            <div class="col-12" *ngIf="faturamento() as fat">
              <div class="painel-numero">
                <div class="d-flex align-items-baseline gap-2">
                  <span class="painel-marca painel-marca-faturamento"></span>
                  <span class="text-muted">Meu faturamento</span>
                </div>
                <div class="painel-total" id="total-faturamento">{{ fat.totalRealizado | moeda }}</div>
                <small class="text-muted d-block mb-3">
                  <span id="atendimentos-faturamento">{{ plural(fat.atendimentosRealizados, 'atendimento realizado', 'atendimentos realizados') }}</span>
                  nos agendamentos feitos por você
                  <span *ngIf="fat.totalPrevisto > 0" id="previsto-faturamento">
                    · mais {{ fat.totalPrevisto | moeda }} previstos até o fim do mês
                  </span>
                </small>
                <app-grafico-barras-diario [pontos]="faturamentoPorDia()" cor="grafico-faturamento"
                                           [descreverValor]="descreverMoeda">
                </app-grafico-barras-diario>
              </div>
            </div>
            <div class="col-12 col-lg-6">
              <div class="painel-numero h-100">
                <div class="d-flex align-items-baseline gap-2">
                  <span class="painel-marca painel-marca-cancelamentos"></span>
                  <span class="text-muted">Cancelamentos <small>(salão)</small></span>
                </div>
                <div class="painel-total" id="total-cancelamentos">{{ dados.totalCancelamentos }}</div>
                <small class="text-muted d-block mb-3">agendamentos cancelados no mês</small>
                <app-grafico-barras-diario [pontos]="cancelamentosPorDia()" cor="grafico-cancelamentos"
                                           [descreverValor]="descreverCancelamentos">
                </app-grafico-barras-diario>
              </div>
            </div>
            <div class="col-12 col-lg-6">
              <div class="painel-numero h-100">
                <div class="d-flex align-items-baseline gap-2">
                  <span class="painel-marca painel-marca-realizados"></span>
                  <span class="text-muted">Procedimentos realizados <small>(salão)</small></span>
                </div>
                <div class="painel-total" id="total-realizados">{{ dados.totalProcedimentosRealizados }}</div>
                <small class="text-muted d-block mb-3">
                  procedimentos já feitos no mês
                  <span *ngIf="dados.totalProcedimentosPrevistos > 0" id="total-previstos">
                    · mais {{ dados.totalProcedimentosPrevistos }} {{ dados.totalProcedimentosPrevistos === 1 ? 'previsto' : 'previstos' }} até o fim do mês
                  </span>
                </small>
                <app-grafico-barras-diario [pontos]="realizadosPorDia()" cor="grafico-realizados"
                                           [descreverValor]="descreverProcedimentos">
                </app-grafico-barras-diario>
              </div>
            </div>
          </div>

          <details class="mt-3">
            <summary class="text-muted small">Ver os números por dia em tabela</summary>
            <p *ngIf="diasComMovimento().length === 0" class="small text-muted mt-2 mb-0">Nenhum movimento neste mês.</p>
            <div *ngIf="diasComMovimento().length > 0" class="table-responsive" tabindex="0" role="region" aria-label="Números por dia">
            <table class="table table-sm mt-2 mb-0 painel-tabela">
              <thead><tr><th>Dia</th><th class="text-end">Meu faturamento</th><th class="text-end">Cancelamentos</th><th class="text-end">Procedimentos realizados</th></tr></thead>
              <tbody>
                <tr *ngFor="let dia of diasComMovimento()">
                  <td>{{ dia.data.slice(8) }}/{{ dia.data.slice(5, 7) }}</td>
                  <td class="text-end">{{ dia.faturamento | moeda }}</td>
                  <td class="text-end">{{ dia.cancelamentos }}</td>
                  <td class="text-end">{{ dia.procedimentosRealizados }}</td>
                </tr>
              </tbody>
            </table>
            </div>
          </details>
        </ng-container>
      </div>
    </div>
  `
})
export class DashboardComponent implements OnInit {
  private readonly service = inject(EstatisticaService);
  private readonly destroyRef = inject(DestroyRef);
  /** Mês pedido (AAAA-MM); undefined = mês atual, decidido pela API. */
  private readonly mesPedido$ = new Subject<string | undefined>();
  private ultimoMesPedido: string | undefined;

  readonly estatistica = signal<EstatisticaMensal | null>(null);
  readonly faturamento = signal<FaturamentoMensal | null>(null);
  readonly mesesComDados = signal<string[]>([]);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);

  readonly opcoes = computed(() => opcoesDeMes(this.mesesComDados(), this.estatistica()?.mes ?? null));
  readonly nomeDoMesExibido = computed(() => {
    const mes = this.estatistica()?.mes;
    return mes ? nomeDoMes(mes) : '...';
  });
  readonly cancelamentosPorDia = computed<PontoDiario[]>(() =>
    (this.estatistica()?.dias ?? []).map(dia => ({ data: dia.data, valor: dia.cancelamentos })));
  readonly realizadosPorDia = computed<PontoDiario[]>(() =>
    (this.estatistica()?.dias ?? []).map(dia => ({ data: dia.data, valor: dia.procedimentosRealizados })));
  readonly faturamentoPorDia = computed<PontoDiario[]>(() => this.faturamento()?.dias ?? []);
  /** Uma linha por dia com algum movimento: faturamento do usuário + números do salão. */
  readonly diasComMovimento = computed(() => {
    const faturamentoDoDia = new Map((this.faturamento()?.dias ?? []).map(dia => [dia.data, dia.valor]));
    return (this.estatistica()?.dias ?? [])
      .map(dia => ({ ...dia, faturamento: faturamentoDoDia.get(dia.data) ?? 0 }))
      .filter(dia => dia.cancelamentos > 0 || dia.procedimentosRealizados > 0 || dia.faturamento > 0);
  });

  readonly nomeDoMes = nomeDoMes;
  readonly plural = plural;
  readonly descreverMoeda = (valor: number): string => formatarMoeda(valor);
  readonly descreverCancelamentos = (valor: number): string => plural(valor, 'cancelamento', 'cancelamentos');
  readonly descreverProcedimentos = (valor: number): string => plural(valor, 'procedimento', 'procedimentos');

  ngOnInit(): void {
    this.mesPedido$.pipe(
      tap(() => { this.carregando.set(true); this.erro.set(null); }),
      switchMap(mes => forkJoin({
        estatistica: this.service.mensal(mes),
        faturamento: this.service.meuFaturamento(mes)
      }).pipe(
        catchError(() => {
          this.erro.set('Não foi possível carregar os números do mês. Verifique se o serviço de agendamento está no ar.');
          return of(null);
        })
      )),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(resposta => {
      this.carregando.set(false);
      if (resposta) {
        this.estatistica.set(resposta.estatistica);
        this.faturamento.set(resposta.faturamento);
      }
    });

    // Sem a lista de meses o dashboard ainda funciona: o seletor mostra só o mês exibido.
    this.service.mesesComAgendamentos().pipe(
      catchError(() => of([] as string[])),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(meses => this.mesesComDados.set(meses));

    this.buscar(undefined);
  }

  escolherMes(mes: string): void {
    if (mes !== this.estatistica()?.mes) {
      this.buscar(mes);
    }
  }

  recarregar(): void {
    this.buscar(this.ultimoMesPedido);
  }

  private buscar(mes: string | undefined): void {
    this.ultimoMesPedido = mes;
    this.mesPedido$.next(mes);
  }
}
