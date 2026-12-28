import { Component, computed, input, output } from '@angular/core';

/**
 * Rodapé de paginação reutilizável: "Mostrando X–Y de Z" à esquerda
 * e os botões de página à direita (mesmo visual da tela de Clientes).
 */
@Component({
  standalone: false,
  selector: 'app-paginacao',
  template: `
    <div *ngIf="totalElementos() > 0"
         class="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 mt-3">
      <small class="text-muted">
        Mostrando {{ inicio() }}–{{ fim() }} de {{ totalElementos() }} {{ rotulo() }}
      </small>
      <nav [attr.aria-label]="'Paginação de ' + rotulo()">
        <ul class="pagination pagination-sm mb-0">
          <li class="page-item" [class.disabled]="pagina() === 0">
            <button class="page-link" (click)="irPara(pagina() - 1)" aria-label="Anterior">
              <i class="bi bi-chevron-left"></i>
            </button>
          </li>
          <li *ngFor="let numero of paginasVisiveis()" class="page-item" [class.active]="numero === pagina()">
            <button class="page-link" (click)="irPara(numero)">{{ numero + 1 }}</button>
          </li>
          <li class="page-item" [class.disabled]="pagina() >= totalPaginas() - 1">
            <button class="page-link" (click)="irPara(pagina() + 1)" aria-label="Próxima">
              <i class="bi bi-chevron-right"></i>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  `,
  styles: [`
    .page-link {
      color: var(--marca);
    }

    .page-item.active .page-link {
      background-color: var(--marca);
      border-color: var(--marca);
      color: #fff;
    }
  `]
})
export class PaginacaoComponent {
  private static readonly MAX_BOTOES = 5;

  /** Página atual, começando em 0. */
  readonly pagina = input.required<number>();
  readonly tamanho = input.required<number>();
  readonly totalElementos = input.required<number>();
  /** Ex.: "procedimento(s)". */
  readonly rotulo = input('registro(s)');

  readonly paginaChange = output<number>();

  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.totalElementos() / this.tamanho())));
  readonly inicio = computed(() => this.pagina() * this.tamanho() + 1);
  readonly fim = computed(() => Math.min((this.pagina() + 1) * this.tamanho(), this.totalElementos()));

  readonly paginasVisiveis = computed(() => {
    const max = PaginacaoComponent.MAX_BOTOES;
    const total = this.totalPaginas();
    const inicio = Math.max(0, Math.min(this.pagina() - Math.floor(max / 2), total - max));
    const fim = Math.min(total, inicio + max);
    return Array.from({ length: fim - inicio }, (_, i) => inicio + i);
  });

  irPara(numero: number): void {
    if (numero >= 0 && numero < this.totalPaginas() && numero !== this.pagina()) {
      this.paginaChange.emit(numero);
    }
  }
}
