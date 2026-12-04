import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

@Component({
  standalone: false,
  selector: 'app-dashboard',
  template: `
    <nav class="navbar navbar-expand-md navbar-dark bg-primary px-3 shadow-sm">
      <div class="container-fluid">
        <a class="navbar-brand fw-bold" href="#">Painel</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navbarNav">
          <ul class="navbar-nav ms-auto">
            <li class="nav-item">
              <button class="btn btn-light btn-sm text-primary" (click)="logout()">Sair</button>
            </li>
          </ul>
        </div>
      </div>
    </nav>

    <div class="container mt-4">
      <div class="row mb-4">
        <div class="col-12">
          <button class="btn btn-success btn-lg w-100 shadow-sm custom-btn-success" routerLink="/cadastro-pessoa">
            + Novo Cliente
          </button>
        </div>
      </div>
      <div class="row">
        <div class="col-12 col-md-4 mb-3">
          <div class="card border-0 shadow-sm p-3 text-center">
            <h5 class="text-muted small">Usuário Logado</h5>
            <h4 class="text-primary mb-0">{{ (user$ | async)?.username }}</h4>
          </div>
        </div>
        <div class="col-12 col-md-8">
          <div class="card border-0 shadow-sm p-4">
            <h2>Dashboard</h2>
            <p class="text-muted">Área administrativa.</p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class DashboardComponent {
  user$: Observable<any>;

  constructor(private auth: AuthService, private router: Router) {
    this.user$ = this.auth.getCurrentUser();
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}