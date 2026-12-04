import { Component, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { PessoaService } from '../../services/pessoa.service';
import { Router } from '@angular/router';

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
                  <input formControlName="nome" class="form-control" placeholder="Ex: Maria Silva">
                </div>
                <div class="col-12 col-md-6 mb-3">
                  <label class="form-label">E-mail</label>
                  <input type="email" formControlName="email" class="form-control" placeholder="exemplo@email.com">
                </div>
              </div>

              <div class="row">
                <div class="col-12 col-sm-6 col-md-4 mb-3">
                  <label class="form-label">CPF</label>
                  <input formControlName="cpf" class="form-control" placeholder="000.000.000-00">
                </div>
                <div class="col-12 col-sm-6 col-md-4 mb-3">
                  <label class="form-label">Telefone</label>
                  <input formControlName="telefone" class="form-control" placeholder="(00) 00000-0000">
                </div>
                <div class="col-12 col-md-4 mb-3">
                  <label class="form-label">Data de Nascimento</label>
                  <input type="date" formControlName="dataNascimento" class="form-control">
                </div>
              </div>

              <h5 class="text-primary mt-3 mb-3">Endereço</h5>
              <div formGroupName="endereco">
                <div class="row">
                  <div class="col-12 col-md-8 mb-3">
                    <label class="form-label">Logradouro</label>
                    <input formControlName="logradouro" class="form-control" placeholder="Rua, Avenida, etc.">
                  </div>
                  <div class="col-12 col-md-4 mb-3">
                    <label class="form-label">Número</label>
                    <input formControlName="numero" class="form-control" placeholder="123">
                  </div>
                </div>

                <div class="row">
                  <div class="col-12 col-md-6 mb-3">
                    <label class="form-label">Complemento</label>
                    <input formControlName="complemento" class="form-control" placeholder="Apto, Bloco (Opcional)">
                  </div>
                  <div class="col-12 col-md-6 mb-3">
                    <label class="form-label">Bairro</label>
                    <input formControlName="bairro" class="form-control" placeholder="Centro">
                  </div>
                </div>

                <div class="row">
                  <div class="col-12 col-sm-6 col-md-5 mb-3">
                    <label class="form-label">Cidade</label>
                    <input formControlName="cidade" class="form-control" placeholder="São Paulo">
                  </div>
                  <div class="col-6 col-sm-2 col-md-3 mb-3">
                    <label class="form-label">UF</label>
                    <input formControlName="estado" class="form-control" placeholder="SP">
                  </div>
                  <div class="col-6 col-sm-4 col-md-4 mb-3">
                    <label class="form-label">CEP</label>
                    <input formControlName="cep" class="form-control" placeholder="00000-000">
                  </div>
                </div>
              </div>

              <!-- No celular o botão ocupa a largura toda; a partir do tablet fica compacto à direita -->
              <div class="d-grid d-sm-flex justify-content-sm-end mt-3">
                <button type="submit" class="btn btn-primary px-4 py-2 fw-semibold shadow-sm" [disabled]="form.invalid">
                  <i class="bi bi-check2-circle me-1"></i> Salvar Cadastro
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

  onSubmit() {
    this.success.set('');
    this.error.set('');
    this.pessoaService.cadastrarPessoa(this.form.value).subscribe({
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