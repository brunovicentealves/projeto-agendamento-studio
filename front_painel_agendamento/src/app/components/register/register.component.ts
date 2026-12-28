import { Component, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  standalone: false,
  selector: 'app-register',
  template: `
    <main class="auth-page">
      <div class="card-container">
        <div class="card shadow-2xl animate-fade-in">
          <div class="card-body p-4 p-md-5">
            <!-- Título e Subtítulo -->
            <div class="text-center mb-4">
              <h1 class="brand-title">SalãoNaMão</h1>
              <p class="brand-subtitle mt-2">Crie sua conta<br>e comece a gerenciar seu salão.</p>
            </div>

            <!-- Formulário -->
            <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="mt-4">
              <div class="mb-4">
                <label for="username" class="form-label small fw-bold text-muted text-uppercase">Usuário</label>
                <div class="input-group">
                  <span class="input-group-text bg-light border-0"><i class="bi bi-person"></i></span>
                  <input id="username" autocomplete="username" autocapitalize="none" formControlName="username" class="form-control bg-light border-0 py-2 shadow-none" placeholder="Digite seu usuário">
                </div>
              </div>

              <div class="mb-4">
                <label for="email" class="form-label small fw-bold text-muted text-uppercase">E-mail</label>
                <div class="input-group">
                  <span class="input-group-text bg-light border-0"><i class="bi bi-envelope"></i></span>
                  <input type="email" id="email" autocomplete="email" formControlName="email" class="form-control bg-light border-0 py-2 shadow-none" placeholder="seu@email.com">
                </div>
              </div>

              <div class="mb-4">
                <label for="password" class="form-label small fw-bold text-muted text-uppercase">Senha</label>
                <div class="input-group">
                  <span class="input-group-text bg-light border-0"><i class="bi bi-lock"></i></span>
                  <input type="password" id="password" autocomplete="new-password" formControlName="password" class="form-control bg-light border-0 py-2 shadow-none" placeholder="Mínimo 6 caracteres">
                </div>
              </div>

              <button type="submit" class="btn btn-primary w-100 py-3 fw-bold mt-2 shadow-sm" [disabled]="registerForm.invalid">
                Cadastrar
              </button>

              <div *ngIf="success()" role="status" class="alert alert-success mt-3 text-center small border-0 py-2">{{ success() }}</div>
              <div *ngIf="error()" role="alert" class="alert alert-danger mt-3 text-center small border-0 py-2">{{ error() }}</div>
            </form>

            <div class="mt-4 text-center">
              <a routerLink="/login" class="link-auth text-decoration-none text-primary fw-semibold small">
                Já tem uma conta? <span class="text-decoration-underline">Faça login</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>
  `,
  styleUrls: ['../shared/auth-layout.css']
})
export class RegisterComponent {
  registerForm: FormGroup;
  readonly success = signal('');
  readonly error = signal('');

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.registerForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  onSubmit() {
    this.error.set('');
    this.success.set('');
    this.auth.register(this.registerForm.value).subscribe({
      next: () => {
        this.success.set('Cadastro realizado com sucesso! Redirecionando...');
        setTimeout(() => this.router.navigate(['/login']), 1500);
      },
      error: (err) => {
        // Mensagem da API (ex.: "Este e-mail já está cadastrado"); sem ela, usa a genérica
        this.error.set(err.error?.mensagem || 'Erro ao cadastrar usuário. Tente novamente.');
      }
    });
  }
}