import { Component, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, filter, map } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { AuthResponse } from '../../../models/auth.model';
import { ITENS_MENU, ITENS_RELATORIOS, ItemMenu } from './itens-menu';

/**
 * Navegação do painel.
 * No computador (a partir de 992px) é um menu lateral, que pode ser recolhido
 * para mostrar só os ícones; abaixo disso os itens ficam no menu sanduíche.
 */
@Component({
  standalone: false,
  selector: 'app-navbar',
  template: `
    <header class="barra navbar navbar-dark bg-primary px-3 shadow-sm">
      <div class="container-fluid justify-content-between justify-content-lg-start gap-lg-3 px-lg-0">
        <button class="navbar-toggler border-0 shadow-none d-none d-lg-block px-0" type="button"
                aria-controls="painelMenu" [attr.aria-expanded]="!recolhido"
                [attr.aria-label]="recolhido ? 'Expandir menu' : 'Recolher menu'"
                (click)="alternarRecolhido()">
          <i class="bi bi-list text-white fs-2 lh-1 d-block" aria-hidden="true"></i>
        </button>

        <a class="navbar-brand fw-bold" routerLink="/dashboard" (click)="closeMenu()">SalãoNaMão</a>

        <button class="navbar-toggler border-0 shadow-none d-lg-none" type="button"
                aria-controls="painelMenu" [attr.aria-expanded]="menuOpen"
                aria-label="Abrir menu" (click)="toggleMenu()">
          <i class="bi bi-list text-white fs-2 lh-1 d-block" aria-hidden="true"></i>
        </button>
      </div>
    </header>

    <nav class="menu" id="painelMenu" aria-label="Menu principal"
         [class.aberto]="menuOpen" [class.recolhido]="recolhido">
      <div class="usuario" *ngIf="user$ | async as user">
        <div class="avatar d-none d-lg-block" aria-hidden="true">{{ user.username.charAt(0).toUpperCase() }}</div>
        <small class="d-block lh-1 opacity-75 d-lg-none">Usuário logado</small>
        <strong class="rotulo text-break">{{ user.username }}</strong>
      </div>

      <ng-container *ngFor="let item of itens"
                    [ngTemplateOutlet]="link" [ngTemplateOutletContext]="{ $implicit: item }"></ng-container>

      <div class="secao d-none d-lg-block"><span class="rotulo">Relatórios</span></div>
      <ng-container *ngFor="let item of relatorios"
                    [ngTemplateOutlet]="link" [ngTemplateOutletContext]="{ $implicit: item }"></ng-container>

      <div class="secao d-none d-lg-block"></div>
      <button class="item sair" type="button" aria-label="Sair" [title]="recolhido ? 'Sair' : ''" (click)="logout()">
        <i class="bi bi-box-arrow-right" aria-hidden="true"></i> <span class="rotulo">Sair</span>
      </button>
    </nav>

    <ng-template #link let-item>
      <a class="item" [routerLink]="item.rota" [class.active]="ativo(item)"
         [attr.aria-current]="ativo(item) ? 'page' : null" [attr.aria-label]="item.rotulo"
         [title]="recolhido ? item.rotulo : ''" (click)="closeMenu()">
        <i class="bi {{ item.icone }}" aria-hidden="true"></i> <span class="rotulo">{{ item.rotulo }}</span>
      </a>
    </ng-template>
  `,
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {
  readonly user$: Observable<AuthResponse | null>;
  readonly itens = ITENS_MENU;
  readonly relatorios = ITENS_RELATORIOS;

  /** Menu sanduíche aberto (celular e tablet). */
  menuOpen = false;
  /** Menu lateral só com os ícones (computador). */
  recolhido = false;

  /** O menu continua na tela ao navegar, então precisa ser avisado de cada troca de rota. */
  private readonly url: Signal<string>;

  constructor(private auth: AuthService, private router: Router) {
    this.user$ = this.auth.getCurrentUser();
    this.url = toSignal(
      this.router.events.pipe(
        filter(evento => evento instanceof NavigationEnd),
        map(evento => evento.urlAfterRedirects)
      ),
      { initialValue: this.router.url }
    );
  }

  ativo(item: ItemMenu): boolean {
    return item.areas.some(area => this.url().startsWith(area));
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }

  alternarRecolhido(): void {
    this.recolhido = !this.recolhido;
  }

  logout(): void {
    this.closeMenu();
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
