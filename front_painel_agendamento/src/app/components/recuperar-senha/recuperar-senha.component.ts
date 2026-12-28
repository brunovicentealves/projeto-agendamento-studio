import { Component, inject, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

/** Pede o link de recuperação. A tela mostra a mesma mensagem para e-mail cadastrado ou não. */
@Component({
  standalone: false,
  selector: 'app-recuperar-senha',
  template: `
    <main class="auth-page">
      <div class="card-container">
        <div class="card shadow-2xl animate-fade-in">
          <div class="card-body p-4 p-md-5">
            <div class="text-center mb-4">
              <h1 class="brand-title">SalãoNaMão</h1>
              <p class="brand-subtitle mt-2">Esqueceu a senha ou o usuário?<br>Enviamos um link para o seu e-mail.</p>
            </div>

            <div *ngIf="enviado(); else formulario" role="status" class="alert alert-success text-center border-0 mb-0">
              <p class="fw-semibold mb-2">{{ enviado() }}</p>
              <p class="small mb-0">O link vale por 30 minutos. Se não chegar, olhe a caixa de spam ou peça de novo depois de 1 minuto.</p>
            </div>

            <ng-template #formulario>
              <form [formGroup]="form" (ngSubmit)="onSubmit()" class="mt-4">
                <div class="mb-4">
                  <label for="email" class="form-label small fw-bold text-muted text-uppercase">E-mail do cadastro</label>
                  <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-envelope" aria-hidden="true"></i></span>
                    <input type="email" id="email" autocomplete="email" formControlName="email" class="form-control bg-light border-0 py-2 shadow-none" placeholder="seu@email.com">
                  </div>
                </div>

                <button type="submit" class="btn btn-primary w-100 py-3 fw-bold mt-2 shadow-sm" [disabled]="form.invalid || enviando()">
                  {{ enviando() ? 'Enviando...' : 'Enviar link' }}
                </button>

                <div *ngIf="erro()" role="alert" class="alert alert-danger mt-3 text-center small border-0 py-2">{{ erro() }}</div>
              </form>
            </ng-template>

            <div class="mt-4 text-center">
              <button *ngIf="enviado()" type="button" class="btn btn-link link-auth text-primary fw-semibold small" (click)="pedirDeNovo()">Pedir de novo</button>
              <a routerLink="/login" class="link-auth text-decoration-underline text-primary fw-semibold small">Voltar para o login</a>
            </div>
          </div>
        </div>
      </div>
    </main>
  `,
  styleUrls: ['../shared/auth-layout.css']
})
export class RecuperarSenhaComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]]
  });
  readonly enviando = signal(false);
  readonly enviado = signal('');
  readonly erro = signal('');

  onSubmit(): void {
    if (this.form.invalid || this.enviando()) {
      return;
    }
    this.erro.set('');
    this.enviando.set(true);
    this.auth.pedirRecuperacaoSenha(this.form.getRawValue().email).pipe(
      finalize(() => this.enviando.set(false))
    ).subscribe({
      next: resposta => this.enviado.set(resposta.mensagem),
      error: err => this.erro.set(err.error?.mensagem || 'Não foi possível enviar o link. Tente novamente.')
    });
  }

  pedirDeNovo(): void {
    this.enviado.set('');
  }
}
