import { Component } from '@angular/core';

/**
 * Moldura das telas de quem está logado: o menu e, ao lado (computador) ou
 * abaixo (celular), a tela da rota atual.
 */
@Component({
  standalone: false,
  selector: 'app-painel-layout',
  template: `
    <app-navbar></app-navbar>
    <main><router-outlet></router-outlet></main>
  `,
  styles: [`
    @media (min-width: 992px) {
      :host { display: flex; padding-top: var(--painel-barra-altura); }
      /* sem o min-width, tabelas largas empurrariam a página para o lado */
      main { flex: 1; min-width: 0; }
    }
  `]
})
export class PainelLayoutComponent {}
