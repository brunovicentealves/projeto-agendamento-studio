import { Component, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { PessoaService } from '../../services/pessoa.service';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

@Component({
  standalone: false,
  selector: 'app-cadastro-pessoa',
  template: `
    <app-navbar></app-navbar>

    <div class="container mt-4 mb-5">
          <div class="card border-0 shadow-sm p-4">
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-4">
              <h2 class="mb-0">Cadastro de Clientes</h2>
              <a class="btn btn-outline-primary btn-sm" routerLink="/dashboard">
                <i class="bi bi-arrow-left me-1"></i> Voltar ao Dashboard
              </a>
            </div>

            <form [formGroup]="form" (ngSubmit)="onSubmit()">
              <h5 class="text-primary mb-3">Dados Pessoais</h5>
              <div class="row">
                <div class="col-12 col-md-6 mb-3">
                  <label class="form-label">Nome Completo</label>
                  <input formControlName="nome" class="form-control" placeholder="Ex: Maria Silva" [class.is-invalid]="invalido('nome')">
                  <div class="invalid-feedback">Informe o nome completo.</div>
                </div>
                <div class="col-12 col-md-6 mb-3">
                  <label class="form-label">E-mail</label>
                  <input type="email" formControlName="email" class="form-control" placeholder="exemplo@email.com" [class.is-invalid]="invalido('email')">
                  <div class="invalid-feedback">Informe um e-mail válido.</div>
                </div>
              </div>

              <div class="row">
                <div class="col-12 col-sm-6 col-md-4 mb-3">
                  <label class="form-label">CPF</label>
                  <input formControlName="cpf" class="form-control" placeholder="000.000.000-00" appMascara="cpf" inputmode="numeric" [class.is-invalid]="invalido('cpf')">
                  <div class="invalid-feedback">CPF incompleto. Formato: 000.000.000-00.</div>
                </div>
                <div class="col-12 col-sm-6 col-md-4 mb-3">
                  <label class="form-label">Telefone</label>
                  <input formControlName="telefone" class="form-control" placeholder="(00) 00000-0000" appMascara="telefone" inputmode="tel" [class.is-invalid]="invalido('telefone')">
                  <div class="invalid-feedback">Telefone incompleto. Formato: (00) 00000-0000.</div>
                </div>
                <div class="col-12 col-md-4 mb-3">
                  <label class="form-label">Data de Nascimento</label>
                  <input type="date" formControlName="dataNascimento" class="form-control" [class.is-invalid]="invalido('dataNascimento')">
                  <div class="invalid-feedback">Informe a data de nascimento.</div>
                </div>
              </div>

              <h5 class="text-primary mt-3 mb-3">Endereço</h5>
              <div formGroupName="endereco">
                <div class="row">
                  <div class="col-12 col-md-8 mb-3">
                    <label class="form-label">Logradouro</label>
                    <input formControlName="logradouro" class="form-control" placeholder="Rua, Avenida, etc." [class.is-invalid]="invalido('endereco.logradouro')">
                    <div class="invalid-feedback">Informe o logradouro.</div>
                  </div>
                  <div class="col-12 col-md-4 mb-3">
                    <label class="form-label">Número</label>
                    <input formControlName="numero" class="form-control" placeholder="123" [class.is-invalid]="invalido('endereco.numero')">
                    <div class="invalid-feedback">Informe o número.</div>
                  </div>
                </div>

                <div class="row">
                  <div class="col-12 col-md-6 mb-3">
                    <label class="form-label">Complemento</label>
                    <input formControlName="complemento" class="form-control" placeholder="Apto, Bloco (Opcional)">
                  </div>
                  <div class="col-12 col-md-6 mb-3">
                    <label class="form-label">Bairro</label>
                    <input formControlName="bairro" class="form-control" placeholder="Centro" [class.is-invalid]="invalido('endereco.bairro')">
                    <div class="invalid-feedback">Informe o bairro.</div>
                  </div>
                </div>

                <div class="row">
                  <div class="col-12 col-sm-6 col-md-5 mb-3">
                    <label class="form-label">Cidade</label>
                    <input formControlName="cidade" class="form-control" placeholder="São Paulo" [class.is-invalid]="invalido('endereco.cidade')">
                    <div class="invalid-feedback">Informe a cidade.</div>
                  </div>
                  <div class="col-6 col-sm-2 col-md-3 mb-3">
                    <label class="form-label">UF</label>
                    <input formControlName="estado" class="form-control" placeholder="SP" appMascara="uf" [class.is-invalid]="invalido('endereco.estado')">
                    <div class="invalid-feedback">Use a sigla com 2 letras (ex.: SP).</div>
                  </div>
                  <div class="col-6 col-sm-4 col-md-4 mb-3">
                    <label class="form-label">CEP</label>
                    <input formControlName="cep" class="form-control" placeholder="00000-000" appMascara="cep" inputmode="numeric" [class.is-invalid]="invalido('endereco.cep')">
                    <div class="invalid-feedback">CEP incompleto. Formato: 00000-000.</div>
                  </div>
                </div>
              </div>

              <!-- No celular o botão ocupa a largura toda; a partir do tablet fica compacto à direita -->
              <div class="d-grid d-sm-flex justify-content-sm-end mt-3">
                <button type="submit" class="btn btn-primary px-4 py-2 fw-semibold shadow-sm" [disabled]="salvando()">
                  <span *ngIf="salvando()" class="spinner-border spinner-border-sm me-1"></span>
                  <i *ngIf="!salvando()" class="bi bi-check2-circle me-1"></i> Salvar Cadastro
                </button>
              </div>

              <div *ngIf="success()" class="alert alert-success mt-3 text-center">{{ success() }}</div>
              <div *ngIf="error()" class="alert alert-danger mt-3 text-center">{{ error() }}</div>
            </form>
          </div>
    </div>
  `
})
export class CadastroPessoaComponent {
  form: FormGroup;
  readonly success = signal('');
  readonly error = signal('');
  readonly salvando = signal(false);

  constructor(private fb: FormBuilder, private pessoaService: PessoaService, private router: Router) {
    this.form = this.fb.group({
      nome: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      cpf: ['', [Validators.required, Validators.pattern('\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}')]],
      telefone: ['', [Validators.required, Validators.pattern('\\(\\d{2}\\) \\d{4,5}-\\d{4}')]],
      dataNascimento: ['', Validators.required],
      endereco: this.fb.group({
        logradouro: ['', Validators.required],
        numero: ['', Validators.required],
        complemento: [''],
        bairro: ['', Validators.required],
        cidade: ['', Validators.required],
        estado: ['', [Validators.required, Validators.pattern('^[A-Z]{2}$')]],
        cep: ['', [Validators.required, Validators.pattern('\\d{5}-\\d{3}')]]
      })
    });
  }

  /** Campo inválido que o usuário já mexeu: mostra a borda vermelha e a mensagem. */
  invalido(caminho: string): boolean {
    const controle = this.form.get(caminho);
    return !!controle && controle.invalid && controle.touched;
  }

  onSubmit() {
    this.success.set('');
    this.error.set('');

    // Em vez de deixar o botão travado, mostra quais campos faltam
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Corrija os campos destacados em vermelho.');
      return;
    }

    this.salvando.set(true);
    this.pessoaService.cadastrarPessoa(this.form.value).pipe(
      finalize(() => this.salvando.set(false))
    ).subscribe({
      next: () => {
        this.success.set('Cliente cadastrado com sucesso!');
        setTimeout(() => this.router.navigate(['/dashboard']), 1500);
      },
      error: (err) => {
        // Mostra a mensagem da API (ex.: CPF já cadastrado); se não vier, usa a genérica
        this.error.set(err.error?.mensagem || 'Erro ao cadastrar. Verifique os dados e tente novamente.');
      }
    });
  }
}