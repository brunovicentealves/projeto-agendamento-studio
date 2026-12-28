import { Component, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  standalone: false,
  selector: 'app-login',
  template: `
    <main class="auth-page">
      <div class="card-container">
        <div class="card shadow-2xl animate-fade-in">
          <div class="card-body p-4 p-md-5">
            <!-- Título e Subtítulo -->
            <div class="text-center mb-4">
              <h1 class="brand-title">SalãoNaMão</h1>
              <p class="brand-subtitle mt-2">Bem-vindo!<br>Faça login para gerenciar seu salão.</p>
            </div>

            <!-- Formulário -->
            <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="mt-4">
              <div class="mb-4">
                <label for="username" class="form-label small fw-bold text-muted text-uppercase">Usuário</label>
                <div class="input-group">
                  <span class="input-group-text bg-light border-0"><i class="bi bi-person"></i></span>
                  <input id="username" autocomplete="username" autocapitalize="none" formControlName="username" class="form-control bg-light border-0 py-2 shadow-none" placeholder="Digite seu usuário">
                </div>
              </div>

              <div class="mb-4">
                <label for="password" class="form-label small fw-bold text-muted text-uppercase">Senha</label>
                <div class="input-group">
                  <span class="input-group-text bg-light border-0"><i class="bi bi-lock"></i></span>
                  <input type="password" id="password" autocomplete="current-password" formControlName="password" class="form-control bg-light border-0 py-2 shadow-none" placeholder="******">
                </div>
                <div class="text-end">
                  <a routerLink="/recuperar-senha" class="link-auth pe-0 pb-0 text-decoration-underline text-primary fw-semibold small">Esqueci minha senha</a>
                </div>
              </div>

              <button type="submit" class="btn btn-primary w-100 py-3 fw-bold mt-2 shadow-sm" [disabled]="loginForm.invalid">
                Entrar
              </button>

              <div *ngIf="error()" role="alert" class="alert alert-danger mt-3 text-center small border-0 py-2">{{ error() }}</div>
            </form>

            <div class="mt-4 text-center">
              <a routerLink="/register" class="link-auth text-decoration-none text-primary fw-semibold small">
                Não tem uma conta? <span class="text-decoration-underline">Cadastre-se</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>
  `,
  styleUrls: ['../shared/auth-layout.css']
})
export class LoginComponent {
  loginForm: FormGroup;
  readonly error = signal('');

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.loginForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });
  }

  onSubmit() {
    this.error.set('');
    this.auth.login(this.loginForm.value).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: () => {
        this.error.set('Usuário ou senha inválidos. Tente novamente.');
      }
    });
  }
}