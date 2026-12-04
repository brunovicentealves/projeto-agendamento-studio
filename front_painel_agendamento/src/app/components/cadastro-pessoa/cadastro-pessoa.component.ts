import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { PessoaService } from '../../services/pessoa.service';
import { Router } from '@angular/router';

@Component({
  standalone: false,
  selector: 'app-cadastro-pessoa',
  template: `
    <div class="container-fluid mt-4 mb-5">
      <div class="row justify-content-center">
        <div class="col-12 col-lg-10">
          <div class="card shadow-sm p-3 p-md-4">
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
              <h3 class="mb-3 mb-md-0">Cadastro de Clientes</h3>
              <button class="btn btn-outline-secondary btn-sm" routerLink="/dashboard">Voltar ao Dashboard</button>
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

              <button type="submit" class="btn btn-success w-100 mt-3 p-2" [disabled]="form.invalid">Salvar Cadastro</button>

              <div *ngIf="success" class="alert alert-success mt-3 text-center">{{success}}</div>
              <div *ngIf="error" class="alert alert-danger mt-3 text-center">{{error}}</div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `
})
export class CadastroPessoaComponent {
  form: FormGroup;
  success = '';
  error = '';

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
    this.success = '';
    this.error = '';
    this.pessoaService.cadastrarPessoa(this.form.value).subscribe({
      next: () => {
        this.success = 'Cliente cadastrado com sucesso!';
        setTimeout(() => this.router.navigate(['/dashboard']), 1500);
      },
      error: () => {
        this.error = 'Erro ao cadastrar. Verifique os dados e tente novamente.';
      }
    });
  }
}