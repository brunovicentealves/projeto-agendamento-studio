import { Component, computed, input, signal } from '@angular/core';
import { formatarEixo, topoDoEixo } from './eixo.util';

/** Um ponto do gráfico: dia do mês e valor. */
export interface PontoDiario {
  /** AAAA-MM-DD */
  data: string;
  valor: number;
}

/**
 * Gráfico de barras com um valor por dia do mês (uma série só, então sem legenda).
 * Passar o mouse (ou focar com o teclado) numa coluna mostra o dia e o valor, escrito por `descreverValor`
 * (ex.: "3 cancelamentos", "R$ 130,50"). A cor vem da classe em `cor` (variáveis em styles.css).
 */
@Component({
  standalone: false,
  selector: 'app-grafico-barras-diario',
  template: `
    <div class="grafico" [ngClass]="cor()" role="img" [attr.aria-label]="descricao()">
      <div class="grafico-eixo">
        <span>{{ rotuloDoEixo(topo()) }}</span>
        <span>{{ rotuloDoEixo(topo() / 2) }}</span>
        <span>0</span>
      </div>
      <div class="grafico-area" (mouseleave)="destacado.set(null)">
        <div class="grafico-grade"></div>
        <div *ngFor="let ponto of pontos(); let i = index" class="grafico-coluna"
             tabindex="0" [attr.data-dia]="ponto.data"
             (mouseenter)="destacado.set(i)" (focus)="destacado.set(i)" (blur)="destacado.set(null)">
          <div class="grafico-barra" *ngIf="ponto.valor > 0" [style.height.%]="(ponto.valor / topo()) * 100"></div>
          <div class="grafico-dica" *ngIf="destacado() === i" [class.grafico-dica-esquerda]="i > pontos().length / 2">
            <strong>{{ diaMes(ponto.data) }}</strong>: {{ descreverValor()(ponto.valor) }}
          </div>
        </div>
      </div>
      <div></div>
      <div class="grafico-dias">
        <span *ngFor="let ponto of pontos()">{{ rotuloDoDia(ponto.data) }}</span>
      </div>
    </div>
  `
})
export class GraficoBarrasDiarioComponent {
  readonly pontos = input.required<PontoDiario[]>();
  /** Escreve um valor por extenso, para a dica e para leitores de tela. */
  readonly descreverValor = input.required<(valor: number) => string>();
  /** Classe de cor: grafico-cancelamentos | grafico-realizados | grafico-faturamento. */
  readonly cor = input.required<string>();

  readonly destacado = signal<number | null>(null);
  readonly topo = computed(() => topoDoEixo(this.pontos().map(p => p.valor)));
  readonly descricao = computed(() => {
    const total = this.pontos().reduce((soma, p) => soma + p.valor, 0);
    return `Gráfico por dia: ${this.descreverValor()(total)} no mês`;
  });

  readonly rotuloDoEixo = formatarEixo;

  /** "2026-12-05" -> "05/12" */
  diaMes(data: string): string {
    return `${data.slice(8)}/${data.slice(5, 7)}`;
  }

  /** Rótulo do eixo só nos dias 1, 5, 10, 15, 20, 25 e 30, para não embolar. */
  rotuloDoDia(data: string): string {
    const dia = Number(data.slice(8));
    return dia === 1 || dia % 5 === 0 ? String(dia) : '';
  }
}
