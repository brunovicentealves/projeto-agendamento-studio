import { Component, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ProcedimentoService } from '../../services/procedimento.service';
import { formatarDuracao, formatarMoeda } from '../../shared/formatadores';

/** Valor com no máximo N casas decimais (ex.: 150.5 ok, 150.555 não). */
export function casasDecimais(maximo: number): ValidatorFn {
  return (controle: AbstractControl): ValidationErrors | null => {
    const valor = controle.value;
    if (valor === null || valor === '' || valor === undefined) {
      return null;
    }
    const [, decimais = ''] = String(valor).split('.');
    return decimais.length > maximo ? { casasDecimais: { maximo } } : null;
  };
}

@Component({
  standalone: false,
  selector: 'app-cadastro-procedimento',
  template: `
    <div class="container mt-4 mb-5">
      <div class="card border-0 shadow-sm p-4">
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-4">
          <h1 class="h2 mb-0 titulo-da-tela">Cadastro de Procedimento</h1>
          <a class="btn btn-outline-primary btn-sm d-none d-lg-inline-block" routerLink="/procedimentos">
            <i class="bi bi-arrow-left me-1"></i> Voltar aos Procedimentos
          </a>
        </div>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          <h2 class="h5 text-primary mb-3">Dados do Procedimento</h2>

          <div class="row">
            <div class="col-12 mb-3">
              <label class="form-label" for="nome">Nome do Procedimento</label>
              <input id="nome" formControlName="nome" class="form-control" maxlength="100"
                     placeholder="Ex: Limpeza de pele" [class.is-invalid]="invalido('nome')"
                         [attr.aria-invalid]="invalido('nome')" aria-describedby="erro-nome">
              <div class="invalid-feedback" id="erro-nome">Informe o nome do procedimento (até 100 caracteres).</div>
            </div>
          </div>

          <div class="row">
            <div class="col-12 col-md-6 mb-3">
              <label class="form-label" for="valor">Valor</label>
              <div class="input-group has-validation">
                <span class="input-group-text">R$</span>
                <input id="valor" type="number" formControlName="valor" class="form-control" min="0.01" step="0.01"
                       inputmode="decimal" placeholder="150,00" [class.is-invalid]="invalido('valor')"
                         [attr.aria-invalid]="invalido('valor')" aria-describedby="erro-valor">
                <div class="invalid-feedback" id="erro-valor">Informe um valor maior que zero, com até 2 casas decimais.</div>
              </div>
              <small *ngIf="valorFormatado()" class="form-text text-muted">{{ valorFormatado() }}</small>
            </div>

            <div class="col-12 col-md-6 mb-3">
              <label class="form-label" for="duracao">Tempo do Procedimento</label>
              <div class="input-group has-validation">
                <input id="duracao" type="number" formControlName="duracaoMinutos" class="form-control" min="5" max="720"
                       step="5" inputmode="numeric" placeholder="60" [class.is-invalid]="invalido('duracaoMinutos')"
                         [attr.aria-invalid]="invalido('duracaoMinutos')" aria-describedby="erro-duracaoMinutos">
                <span class="input-group-text">minutos</span>
                <div class="invalid-feedback" id="erro-duracaoMinutos">Informe um tempo entre 5 e 720 minutos (12 horas), em número inteiro.</div>
              </div>
              <small *ngIf="duracaoFormatada()" class="form-text text-muted">{{ duracaoFormatada() }}</small>
            </div>
          </div>

          <div class="mb-3">
            <label class="form-label" for="descricao">Descrição <span class="text-muted small">(opcional)</span></label>
            <textarea id="descricao" formControlName="descricao" class="form-control" rows="4" maxlength="500"
                      placeholder="Ex: Limpeza profunda com extração e hidratação"
                      [class.is-invalid]="invalido('descricao')"></textarea>
            <div class="d-flex justify-content-end">
              <small class="text-muted">{{ caracteresDescricao() }}/500</small>
            </div>
          </div>

          <!-- No celular o botão ocupa a largura toda; a partir do tablet fica compacto à direita -->
          <div class="d-grid d-sm-flex justify-content-sm-end mt-3">
            <button type="submit" class="btn btn-primary px-4 py-2 fw-semibold shadow-sm" [disabled]="salvando()">
              <span *ngIf="salvando()" class="spinner-border spinner-border-sm me-1"></span>
              <i *ngIf="!salvando()" class="bi bi-check2-circle me-1"></i> Salvar Procedimento
            </button>
          </div>

          <div *ngIf="success()" class="alert alert-success mt-3 text-center" role="status">{{ success() }}</div>
          <div *ngIf="error()" class="alert alert-danger mt-3 text-center" role="alert">{{ error() }}</div>
        </form>
      </div>
    </div>
  `
})
export class CadastroProcedimentoComponent {
  private readonly fb = inject(FormBuilder);
  private readonly procedimentoService = inject(ProcedimentoService);
  private readonly router = inject(Router);

  readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(100)]],
    valor: [null as number | null, [Validators.required, Validators.min(0.01), Validators.max(9999999.99), casasDecimais(2)]],
    duracaoMinutos: [null as number | null, [Validators.required, Validators.min(5), Validators.max(720), Validators.pattern(/^\d+$/)]],
    descricao: ['', Validators.maxLength(500)]
  });

  readonly success = signal('');
  readonly error = signal('');
  readonly salvando = signal(false);

  /** Prévia formatada enquanto digita: "R$ 150,00" e "1h 30min". */
  private readonly valores = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  readonly valorFormatado = computed(() =>
    this.valores() && this.form.controls.valor.valid ? formatarMoeda(Number(this.form.controls.valor.value)) : '');
  readonly duracaoFormatada = computed(() =>
    this.valores() && this.form.controls.duracaoMinutos.valid ? formatarDuracao(Number(this.form.controls.duracaoMinutos.value)) : '');
  readonly caracteresDescricao = computed(() => (this.valores().descricao ?? '').length);

  /** Campo inválido que o usuário já mexeu: borda vermelha e mensagem. */
  invalido(campo: string): boolean {
    const controle = this.form.get(campo);
    return !!controle && controle.invalid && controle.touched;
  }

  onSubmit(): void {
    this.success.set('');
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Corrija os campos destacados em vermelho.');
      return;
    }

    const { nome, valor, duracaoMinutos, descricao } = this.form.getRawValue();
    this.salvando.set(true);
    this.procedimentoService.cadastrar({
      nome: (nome ?? '').trim(),
      valor: Number(valor),
      duracaoMinutos: Number(duracaoMinutos),
      descricao: descricao?.trim() || undefined
    }).pipe(
      finalize(() => this.salvando.set(false))
    ).subscribe({
      next: () => {
        this.success.set('Procedimento cadastrado com sucesso!');
        setTimeout(() => this.router.navigate(['/procedimentos']), 1500);
      },
      error: (err) => {
        // Mensagem da API (ex.: nome repetido); sem ela, usa a genérica
        this.error.set(err.error?.mensagem || 'Erro ao cadastrar o procedimento. Tente novamente.');
      }
    });
  }
}
