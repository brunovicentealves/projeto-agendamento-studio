import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { AuthResponse } from '../../../models/auth.model';

/**
 * Barra de navegação do painel.
 * Em telas grandes (a partir de 1200px) mostra tudo em linha; abaixo disso
 * os itens ficam recolhidos no menu sanduíche.
 */
@Component({
  standalone: false,
  selector: 'app-navbar',
  template: `
    <nav class="navbar navbar-expand-xl navbar-dark bg-primary px-3 shadow-sm">
      <div class="container-fluid">
        <a class="navbar-brand fw-bold" routerLink="/dashboard" (click)="closeMenu()">SalãoNaMão</a>

        <button class="navbar-toggler border-0 shadow-none" type="button"
                aria-controls="painelNavbar" [attr.aria-expanded]="menuOpen"
                aria-label="Abrir menu" (click)="toggleMenu()">
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" id="painelNavbar" [class.show]="menuOpen">
          <ul class="navbar-nav me-auto mt-3 mt-xl-0 gap-2">
            <li class="nav-item">
              <a class="btn btn-nav" routerLink="/clientes" [class.active]="areaClientes()" (click)="closeMenu()">
                <i class="bi bi-people me-1"></i> Clientes
              </a>
            </li>
            <li class="nav-item">
              <a class="btn btn-nav" routerLink="/procedimentos" [class.active]="areaProcedimentos()" (click)="closeMenu()">
                <i class="bi bi-scissors me-1"></i> Procedimentos
              </a>
            </li>
            <li class="nav-item">
              <a class="btn btn-nav" routerLink="/agendamentos/novo" [class.active]="areaAgendar()" (click)="closeMenu()">
                <i class="bi bi-calendar-plus me-1"></i> Agendar
              </a>
            </li>
            <li class="nav-item">
              <a class="btn btn-nav" routerLink="/agendamentos/calendario" [class.active]="areaAgenda()" (click)="closeMenu()">
                <i class="bi bi-calendar-week me-1"></i> Minha agenda
              </a>
            </li>
            <li class="nav-item">
              <a class="btn btn-nav" routerLink="/agendamentos/lembretes" [class.active]="areaLembretes()" (click)="closeMenu()">
                <i class="bi bi-whatsapp me-1"></i> Lembretes
              </a>
            </li>
          </ul>

          <div class="d-flex flex-column flex-xl-row align-items-xl-center gap-2 gap-xl-3 mt-3 mt-xl-0 pb-2 pb-xl-0">
            <span class="navbar-text text-white d-flex align-items-center">
              <i class="bi bi-person-circle fs-5 me-2"></i>
              <span>
                <small class="d-block lh-1 opacity-75">Usuário logado</small>
                <strong>{{ (user$ | async)?.username }}</strong>
              </span>
            </span>
            <button class="btn btn-light btn-sm text-primary fw-semibold px-3" (click)="logout()">
              <i class="bi bi-box-arrow-right me-1"></i> Sair
            </button>
          </div>
        </div>
      </div>
    </nav>
  `,
  styles: [`
    .btn-nav {
      background-color: rgba(255, 255, 255, 0.18);
      color: #fff;
      border: 1px solid rgba(255, 255, 255, 0.35);
      border-radius: 10px;
      font-weight: 600;
    }

    .btn-nav:hover,
    .btn-nav.active {
      background-color: #fff;
      color: #7c3aed;
    }

    /* No menu sanduíche os botões ocupam a largura toda, mais fáceis de tocar */
    @media (max-width: 1199.98px) {
      .btn-nav,
      .navbar-collapse .btn-light {
        width: 100%;
      }
    }
  `]
})
export class NavbarComponent {
  readonly user$: Observable<AuthResponse | null>;
  menuOpen = false;

  constructor(private auth: AuthService, private router: Router) {
    this.user$ = this.auth.getCurrentUser();
  }

  /** Destaca "Clientes" na listagem e no cadastro de cliente. */
  areaClientes(): boolean {
    return this.router.url.startsWith('/clientes') || this.router.url.startsWith('/cadastro-pessoa');
  }

  /** Destaca "Procedimentos" na listagem e no cadastro de procedimento. */
  areaProcedimentos(): boolean {
    return this.router.url.startsWith('/procedimentos') || this.router.url.startsWith('/cadastro-procedimento');
  }

  /** Destaca "Agendar" no cadastro de agendamento. */
  areaAgendar(): boolean {
    return this.router.url.startsWith('/agendamentos/novo');
  }

  /** Destaca "Minha agenda" no calendário. */
  areaAgenda(): boolean {
    return this.router.url.startsWith('/agendamentos/calendario');
  }

  /** Destaca "Lembretes" na lista de clientes de amanhã. */
  areaLembretes(): boolean {
    return this.router.url.startsWith('/agendamentos/lembretes');
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }

  logout(): void {
    this.closeMenu();
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
