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
 * Passar o mouse, arrastar o dedo ou usar as setas do teclado mostra o dia e o valor, escrito por `descreverValor`
 * (ex.: "3 cancelamentos", "R$ 130,50"). A cor vem da classe em `cor` (variáveis em styles.css).
 */
@Component({
  standalone: false,
  selector: 'app-grafico-barras-diario',
  template: `
    <div class="grafico" [ngClass]="cor()" role="group" [attr.aria-label]="descricao()">
      <div class="grafico-eixo">
        <span>{{ rotuloDoEixo(topo()) }}</span>
        <span>{{ rotuloDoEixo(topo() / 2) }}</span>
        <span>0</span>
      </div>
      <div #area class="grafico-area" tabindex="0" role="slider" aria-label="Dia do mês" aria-valuemin="1"
           [attr.aria-valuemax]="pontos().length" [attr.aria-valuenow]="(destacado() ?? 0) + 1"
           [attr.aria-valuetext]="descricaoDoPonto(destacado() ?? 0)"
           (mouseleave)="destacado.set(null)" (blur)="destacado.set(null)" (focus)="destacarPrimeiro()"
           (keydown.arrowRight)="andar(1, $event)" (keydown.arrowLeft)="andar(-1, $event)"
           (pointerdown)="destacarNoDedo($event, area)" (pointermove)="destacarNoDedo($event, area)">
        <div class="grafico-grade"></div>
        <div *ngFor="let ponto of pontos(); let i = index" class="grafico-coluna"
             [attr.data-dia]="ponto.data" (mouseenter)="destacado.set(i)">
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

  /** No celular a coluna é mais fina que o dedo: vale a mais próxima de onde ele está. */
  destacarNoDedo(evento: PointerEvent, area: HTMLElement): void {
    const { left, width } = area.getBoundingClientRect();
    const total = this.pontos().length;
    const indice = Math.floor(((evento.clientX - left) / width) * total);
    this.destacado.set(Math.min(Math.max(indice, 0), total - 1));
  }

  destacarPrimeiro(): void {
    this.destacado.update(atual => atual ?? 0);
  }

  andar(passo: number, evento: Event): void {
    evento.preventDefault();
    this.destacado.update(atual => Math.min(Math.max((atual ?? 0) + passo, 0), this.pontos().length - 1));
  }

  descricaoDoPonto(indice: number): string {
    const ponto = this.pontos()[indice];
    return ponto ? `${this.diaMes(ponto.data)}: ${this.descreverValor()(ponto.valor)}` : '';
  }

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
