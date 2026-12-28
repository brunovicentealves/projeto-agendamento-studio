import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

function senhasIguais(grupo: AbstractControl): ValidationErrors | null {
  return grupo.get('senha')?.value === grupo.get('confirmacao')?.value ? null : { senhasDiferentes: true };
}

/** Aberta pelo link do e-mail: /redefinir-senha#token=... */
@Component({
  standalone: false,
  selector: 'app-redefinir-senha',
  template: `
    <main class="auth-page">
      <div class="card-container">
        <div class="card shadow-2xl animate-fade-in">
          <div class="card-body p-4 p-md-5">
            <div class="text-center mb-4">
              <h1 class="brand-title">SalãoNaMão</h1>
              <p class="brand-subtitle mt-2">Crie sua nova senha.</p>
            </div>

            <ng-container *ngIf="concluido(); else pendente">
              <div role="status" class="alert alert-success text-center border-0">Senha alterada! Entre com a nova senha.</div>
              <a routerLink="/login" class="btn btn-primary w-100 py-3 fw-bold shadow-sm">Ir para o login</a>
            </ng-container>

            <ng-template #pendente>
              <form *ngIf="token; else semToken" [formGroup]="form" (ngSubmit)="onSubmit()" class="mt-4">
                <div class="mb-4">
                  <label for="senha" class="form-label small fw-bold text-muted text-uppercase">Nova senha</label>
                  <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-lock" aria-hidden="true"></i></span>
                    <input type="password" id="senha" autocomplete="new-password" maxlength="100" formControlName="senha" class="form-control bg-light border-0 py-2 shadow-none" placeholder="Mínimo 6 caracteres">
                  </div>
                </div>

                <div class="mb-4">
                  <label for="confirmacao" class="form-label small fw-bold text-muted text-uppercase">Repita a nova senha</label>
                  <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-lock" aria-hidden="true"></i></span>
                    <input type="password" id="confirmacao" autocomplete="new-password" maxlength="100" formControlName="confirmacao" class="form-control bg-light border-0 py-2 shadow-none" placeholder="Digite de novo" aria-describedby="aviso-confirmacao">
                  </div>
                  <div id="aviso-confirmacao" aria-live="polite" class="small text-danger mt-2">
                    <span *ngIf="form.controls.confirmacao.touched && form.hasError('senhasDiferentes')">As senhas não são iguais.</span>
                  </div>
                </div>

                <button type="submit" class="btn btn-primary w-100 py-3 fw-bold mt-2 shadow-sm" [disabled]="form.invalid || salvando()">
                  {{ salvando() ? 'Salvando...' : 'Salvar nova senha' }}
                </button>

                <div *ngIf="erro()" role="alert" class="alert alert-danger mt-3 text-center small border-0 py-2">{{ erro() }}</div>
              </form>

              <ng-template #semToken>
                <div role="alert" class="alert alert-danger text-center border-0">Este link está incompleto. Abra de novo pelo e-mail ou peça outro.</div>
              </ng-template>

              <div class="mt-4 text-center">
                <a routerLink="/recuperar-senha" class="link-auth text-decoration-underline text-primary fw-semibold small">Pedir um novo link</a>
              </div>
            </ng-template>
          </div>
        </div>
      </div>
    </main>
  `,
  styleUrls: ['../shared/auth-layout.css']
})
export class RedefinirSenhaComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  /** Vem depois do # para não ser enviado ao servidor nem ficar em log de acesso. */
  readonly token = new URLSearchParams(this.route.snapshot.fragment ?? '').get('token');

  readonly form = this.fb.nonNullable.group({
    senha: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
    confirmacao: ['', Validators.required]
  }, { validators: senhasIguais });
  readonly salvando = signal(false);
  readonly concluido = signal(false);
  readonly erro = signal('');

  onSubmit(): void {
    if (!this.token || this.form.invalid || this.salvando()) {
      return;
    }
    this.erro.set('');
    this.salvando.set(true);
    this.auth.redefinirSenha(this.token, this.form.getRawValue().senha).pipe(
      finalize(() => this.salvando.set(false))
    ).subscribe({
      next: () => this.concluido.set(true),
      error: err => this.erro.set(err.error?.mensagem || 'Não foi possível salvar a nova senha. Tente novamente.')
    });
  }
}
