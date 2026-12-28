import { Component, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { PessoaService } from '../../services/pessoa.service';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

@Component({
  standalone: false,
  selector: 'app-cadastro-pessoa',
  template: `
    <div class="container mt-4 mb-5">
          <div class="card border-0 shadow-sm p-4">
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-4">
              <h1 class="h2 mb-0 titulo-da-tela">Cadastro de Clientes</h1>
              <a class="btn btn-outline-primary btn-sm d-none d-lg-inline-block" routerLink="/dashboard">
                <i class="bi bi-arrow-left me-1"></i> Voltar ao Dashboard
              </a>
            </div>

            <form [formGroup]="form" (ngSubmit)="onSubmit()">
              <h2 class="h5 text-primary mb-3">Dados Pessoais</h2>
              <div class="row">
                <div class="col-12 col-md-6 mb-3">
                  <label class="form-label" for="nome">Nome Completo</label>
                  <input id="nome" formControlName="nome" class="form-control" placeholder="Ex: Maria Silva" [class.is-invalid]="invalido('nome')"
                         [attr.aria-invalid]="invalido('nome')" aria-describedby="erro-nome">
                  <div class="invalid-feedback" id="erro-nome">Informe o nome completo.</div>
                </div>
                <div class="col-12 col-md-6 mb-3">
                  <label class="form-label" for="email">E-mail</label>
                  <input type="email" id="email" formControlName="email" class="form-control" placeholder="exemplo@email.com" [class.is-invalid]="invalido('email')"
                         [attr.aria-invalid]="invalido('email')" aria-describedby="erro-email">
                  <div class="invalid-feedback" id="erro-email">Informe um e-mail válido.</div>
                </div>
              </div>

              <div class="row">
                <div class="col-12 col-sm-6 col-md-4 mb-3">
                  <label class="form-label" for="cpf">CPF</label>
                  <input id="cpf" formControlName="cpf" class="form-control" placeholder="000.000.000-00" appMascara="cpf" inputmode="numeric" [class.is-invalid]="invalido('cpf')"
                         [attr.aria-invalid]="invalido('cpf')" aria-describedby="erro-cpf">
                  <div class="invalid-feedback" id="erro-cpf">CPF incompleto. Formato: 000.000.000-00.</div>
                </div>
                <div class="col-12 col-sm-6 col-md-4 mb-3">
                  <label class="form-label" for="telefone">Telefone</label>
                  <input id="telefone" formControlName="telefone" class="form-control" placeholder="(00) 00000-0000" appMascara="telefone" inputmode="tel" [class.is-invalid]="invalido('telefone')"
                         [attr.aria-invalid]="invalido('telefone')" aria-describedby="erro-telefone">
                  <div class="invalid-feedback" id="erro-telefone">Telefone incompleto. Formato: (00) 00000-0000.</div>
                </div>
                <div class="col-12 col-md-4 mb-3">
                  <label class="form-label" for="dataNascimento">Data de Nascimento</label>
                  <input type="date" id="dataNascimento" formControlName="dataNascimento" class="form-control" [class.is-invalid]="invalido('dataNascimento')"
                         [attr.aria-invalid]="invalido('dataNascimento')" aria-describedby="erro-dataNascimento">
                  <div class="invalid-feedback" id="erro-dataNascimento">Informe a data de nascimento.</div>
                </div>
              </div>

              <h2 class="h5 text-primary mt-3 mb-3">Endereço</h2>
              <div formGroupName="endereco">
                <div class="row">
                  <div class="col-12 col-md-8 mb-3">
                    <label class="form-label" for="logradouro">Logradouro</label>
                    <input id="logradouro" formControlName="logradouro" class="form-control" placeholder="Rua, Avenida, etc." [class.is-invalid]="invalido('endereco.logradouro')"
                         [attr.aria-invalid]="invalido('endereco.logradouro')" aria-describedby="erro-logradouro">
                    <div class="invalid-feedback" id="erro-logradouro">Informe o logradouro.</div>
                  </div>
                  <div class="col-12 col-md-4 mb-3">
                    <label class="form-label" for="numero">Número</label>
                    <input id="numero" formControlName="numero" class="form-control" placeholder="123" [class.is-invalid]="invalido('endereco.numero')"
                         [attr.aria-invalid]="invalido('endereco.numero')" aria-describedby="erro-numero">
                    <div class="invalid-feedback" id="erro-numero">Informe o número.</div>
                  </div>
                </div>

                <div class="row">
                  <div class="col-12 col-md-6 mb-3">
                    <label class="form-label" for="complemento">Complemento</label>
                    <input id="complemento" formControlName="complemento" class="form-control" placeholder="Apto, Bloco (Opcional)">
                  </div>
                  <div class="col-12 col-md-6 mb-3">
                    <label class="form-label" for="bairro">Bairro</label>
                    <input id="bairro" formControlName="bairro" class="form-control" placeholder="Centro" [class.is-invalid]="invalido('endereco.bairro')"
                         [attr.aria-invalid]="invalido('endereco.bairro')" aria-describedby="erro-bairro">
                    <div class="invalid-feedback" id="erro-bairro">Informe o bairro.</div>
                  </div>
                </div>

                <div class="row">
                  <div class="col-12 col-sm-6 col-md-5 mb-3">
                    <label class="form-label" for="cidade">Cidade</label>
                    <input id="cidade" formControlName="cidade" class="form-control" placeholder="São Paulo" [class.is-invalid]="invalido('endereco.cidade')"
                         [attr.aria-invalid]="invalido('endereco.cidade')" aria-describedby="erro-cidade">
                    <div class="invalid-feedback" id="erro-cidade">Informe a cidade.</div>
                  </div>
                  <div class="col-6 col-sm-2 col-md-3 mb-3">
                    <label class="form-label" for="estado">UF</label>
                    <input id="estado" formControlName="estado" class="form-control" placeholder="SP" appMascara="uf" [class.is-invalid]="invalido('endereco.estado')"
                         [attr.aria-invalid]="invalido('endereco.estado')" aria-describedby="erro-estado">
                    <div class="invalid-feedback" id="erro-estado">Use a sigla com 2 letras (ex.: SP).</div>
                  </div>
                  <div class="col-6 col-sm-4 col-md-4 mb-3">
                    <label class="form-label" for="cep">CEP</label>
                    <input id="cep" formControlName="cep" class="form-control" placeholder="00000-000" appMascara="cep" inputmode="numeric" [class.is-invalid]="invalido('endereco.cep')"
                         [attr.aria-invalid]="invalido('endereco.cep')" aria-describedby="erro-cep">
                    <div class="invalid-feedback" id="erro-cep">CEP incompleto. Formato: 00000-000.</div>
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

              <div *ngIf="success()" class="alert alert-success mt-3 text-center" role="status">{{ success() }}</div>
              <div *ngIf="error()" class="alert alert-danger mt-3 text-center" role="alert">{{ error() }}</div>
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