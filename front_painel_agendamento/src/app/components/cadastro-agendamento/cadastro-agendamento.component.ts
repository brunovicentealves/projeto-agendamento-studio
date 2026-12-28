import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { finalize, forkJoin } from 'rxjs';
import { Agendamento } from '../../models/agendamento.model';
import { Pessoa } from '../../models/pessoa.model';
import { Procedimento } from '../../models/procedimento.model';
import { AgendamentoService } from '../../services/agendamento.service';
import { PessoaService } from '../../services/pessoa.service';
import { ProcedimentoService } from '../../services/procedimento.service';
import { formatarDuracao } from '../../shared/formatadores';
import {
  HORARIO_ABERTURA, HORARIO_FECHAMENTO, MAXIMO_PROCEDIMENTOS,
  dataIso, dataNaoPassada, deMinutos, emMinutos, horarioDeFuncionamento, mensagemDeErro, quantidadeDeItens
} from './agendamento.validators';

/**
 * Agendar um ou mais procedimentos para um cliente.
 * Valida no navegador o que dá (obrigatórios, data, horário, quantidade, fim do atendimento);
 * o resto (cliente com outro horário no dia, cadastro fora do ar) vem da API com a mensagem dela.
 */
@Component({
  standalone: false,
  selector: 'app-cadastro-agendamento',
  template: `
    <div class="container mt-4 mb-5">
      <div class="card border-0 shadow-sm p-4">
        <h1 class="h2 mb-4 titulo-da-tela">Novo agendamento</h1>

        <div *ngIf="carregando()" class="text-center text-muted py-4">
          <span class="spinner-border spinner-border-sm me-2"></span> Carregando clientes e procedimentos...
        </div>

        <div *ngIf="erroCarregamento()" class="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{{ erroCarregamento() }}</span>
          <button type="button" class="btn btn-outline-danger btn-sm" (click)="carregarOpcoes()">Tentar de novo</button>
        </div>

        <form *ngIf="!carregando() && !erroCarregamento()" [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          <div class="row">
            <div class="col-12 col-md-6 mb-3">
              <label class="form-label" for="cliente">Cliente</label>
              <select id="cliente" formControlName="clienteId" class="form-select" [class.is-invalid]="invalido('clienteId')"
                         [attr.aria-invalid]="invalido('clienteId')" aria-describedby="erro-clienteId">
                <option value="" disabled>Selecione o cliente</option>
                <option *ngFor="let cliente of clientes()" [value]="cliente.id">{{ cliente.nome }} — {{ cliente.cpf }}</option>
              </select>
              <div class="invalid-feedback" id="erro-clienteId">Selecione o cliente.</div>
              <small *ngIf="clientes().length === 0" class="form-text text-muted">
                Nenhum cliente cadastrado. <a routerLink="/cadastro-pessoa">Cadastrar cliente</a>
              </small>
            </div>

            <div class="col-6 col-md-3 mb-3">
              <label class="form-label" for="data">Data</label>
              <input id="data" type="date" formControlName="data" class="form-control" [min]="hoje"
                     [class.is-invalid]="invalido('data')"
                         [attr.aria-invalid]="invalido('data')" aria-describedby="erro-data">
              <div class="invalid-feedback" id="erro-data">
                {{ form.controls.data.hasError('dataPassada') ? 'A data não pode ser no passado.' : 'Informe a data.' }}
              </div>
            </div>

            <div class="col-6 col-md-3 mb-3">
              <label class="form-label" for="horario">Horário de início</label>
              <input id="horario" type="time" formControlName="horario" class="form-control" step="300"
                     [min]="abertura" [max]="fechamento" [class.is-invalid]="invalido('horario')"
                         [attr.aria-invalid]="invalido('horario')" aria-describedby="erro-horario">
              <div class="invalid-feedback" id="erro-horario">
                {{ form.controls.horario.hasError('foraDoHorario')
                    ? 'O salão funciona das ' + abertura + ' às ' + fechamento + '.'
                    : 'Informe o horário.' }}
              </div>
            </div>
          </div>

          <div class="mb-3">
            <div class="d-flex justify-content-between align-items-baseline">
              <span class="form-label mb-1" id="rotulo-procedimentos">Procedimentos</span>
              <small class="text-muted">{{ selecionados().length }}/{{ maximoProcedimentos }} selecionados</small>
            </div>
            <div class="list-group" role="group" aria-labelledby="rotulo-procedimentos" [class.border]="invalido('procedimentoIds')" [class.border-danger]="invalido('procedimentoIds')">
              <label *ngFor="let procedimento of procedimentos()" class="list-group-item d-flex align-items-center gap-2 procedimento">
                <input class="form-check-input m-0" type="checkbox" [attr.data-id]="procedimento.id"
                       [checked]="estaSelecionado(procedimento.id)" (change)="alternarProcedimento(procedimento.id)">
                <span class="flex-grow-1 d-lg-flex justify-content-between">
                  {{ procedimento.nome }}
                  <small class="text-muted d-block">{{ procedimento.duracaoMinutos | duracao }}</small>
                </span>
                <span class="fw-semibold text-nowrap">{{ procedimento.valor | moeda }}</span>
              </label>
              <div *ngIf="procedimentos().length === 0" class="list-group-item text-muted">
                Nenhum procedimento cadastrado. <a routerLink="/cadastro-procedimento">Cadastrar procedimento</a>
              </div>
            </div>
            <div *ngIf="invalido('procedimentoIds')" class="text-danger small mt-1">
              {{ form.controls.procedimentoIds.hasError('muitosItens')
                  ? 'Escolha no máximo ' + maximoProcedimentos + ' procedimentos.'
                  : 'Escolha ao menos um procedimento.' }}
            </div>
          </div>

          <div class="row g-2 mb-2 resumo d-none d-lg-flex">
            <div class="col-6 col-md-4">
              <div class="border rounded p-2 h-100">
                <small class="text-muted d-block">Duração total</small>
                <strong id="duracao-total">{{ (duracaoTotal() | duracao) || '—' }}</strong>
              </div>
            </div>
            <div class="col-6 col-md-4">
              <div class="border rounded p-2 h-100">
                <small class="text-muted d-block">Valor total</small>
                <strong id="valor-total">{{ valorTotal() | moeda }}</strong>
              </div>
            </div>
            <div class="col-12 col-md-4">
              <div class="border rounded p-2 h-100" [class.border-danger]="passaDoFechamento()">
                <small class="text-muted d-block">Término previsto</small>
                <strong>{{ horarioFim() || '—' }}</strong>
              </div>
            </div>
          </div>
          <div *ngIf="passaDoFechamento()" class="text-danger small mb-2">
            O atendimento terminaria às {{ horarioFim() }}, depois do fechamento ({{ fechamento }}).
            Escolha um horário mais cedo ou menos procedimentos.
          </div>

          <!-- No celular fica preso embaixo, com o total: dá para agendar sem rolar até o fim -->
          <div class="rodape-acao">
            <div *ngIf="sucesso()" class="alert alert-success text-center" role="status">
              {{ sucesso() }}
              <a *ngIf="ultimoAgendamento() as criado" id="ver-na-agenda" class="alert-link ms-1"
                 routerLink="/agendamentos/calendario" [queryParams]="{ data: criado.data }">Ver na agenda</a>
            </div>
            <div *ngIf="erro()" class="alert alert-danger text-center" role="alert">{{ erro() }}</div>

            <div class="d-flex justify-content-between justify-content-lg-end align-items-center gap-3">
              <div class="d-lg-none" id="total-celular" aria-live="polite">
                <strong class="fs-5">{{ valorTotal() | moeda }}</strong>
                <small class="text-muted d-block">{{ resumoDoHorario() }}</small>
              </div>
              <button type="submit" class="btn btn-primary px-4 py-2 fw-semibold shadow-sm" [disabled]="salvando()">
                <span *ngIf="salvando()" class="spinner-border spinner-border-sm me-1"></span>
                <i *ngIf="!salvando()" class="bi bi-calendar-check me-1" aria-hidden="true"></i> Agendar
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `
})
export class CadastroAgendamentoComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly agendamentoService = inject(AgendamentoService);
  private readonly pessoaService = inject(PessoaService);
  private readonly procedimentoService = inject(ProcedimentoService);

  readonly abertura = HORARIO_ABERTURA;
  readonly fechamento = HORARIO_FECHAMENTO;
  readonly maximoProcedimentos = MAXIMO_PROCEDIMENTOS;
  readonly hoje = dataIso(new Date());

  readonly form = this.fb.nonNullable.group({
    clienteId: ['', Validators.required],
    data: ['', [Validators.required, dataNaoPassada()]],
    horario: ['', [Validators.required, horarioDeFuncionamento()]],
    procedimentoIds: [[] as string[], quantidadeDeItens(1, MAXIMO_PROCEDIMENTOS)]
  });

  readonly clientes = signal<Pessoa[]>([]);
  readonly procedimentos = signal<Procedimento[]>([]);
  readonly carregando = signal(true);
  readonly erroCarregamento = signal('');
  readonly salvando = signal(false);
  readonly sucesso = signal('');
  readonly erro = signal('');
  /** Último agendamento criado: o link "Ver na agenda" abre a semana dele. */
  readonly ultimoAgendamento = signal<Agendamento | null>(null);

  /** Resumo recalculado a cada mudança no formulário. */
  private readonly valores = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  readonly selecionados = computed(() => {
    const ids = this.valores().procedimentoIds ?? [];
    return this.procedimentos().filter(p => ids.includes(p.id));
  });
  readonly duracaoTotal = computed(() => this.selecionados().reduce((total, p) => total + p.duracaoMinutos, 0));
  readonly valorTotal = computed(() => this.selecionados().reduce((total, p) => total + Number(p.valor), 0));
  readonly horarioFim = computed(() => {
    const inicio = this.valores().horario;
    return inicio && this.duracaoTotal() > 0 ? deMinutos(emMinutos(inicio) + this.duracaoTotal()) : '';
  });
  /** "14:00 às 15:45"; sem o horário, a duração; sem procedimento, o que falta fazer. */
  readonly resumoDoHorario = computed(() => {
    if (this.duracaoTotal() === 0) {
      return 'Escolha os procedimentos';
    }
    const fim = this.horarioFim();
    return fim ? `${this.valores().horario} às ${fim}` : formatarDuracao(this.duracaoTotal());
  });
  readonly passaDoFechamento = computed(() => {
    const inicio = this.valores().horario;
    return !!inicio && this.duracaoTotal() > 0
      && emMinutos(inicio) + this.duracaoTotal() > emMinutos(HORARIO_FECHAMENTO);
  });

  ngOnInit(): void {
    // vindo de um horário livre da agenda: ?data=AAAA-MM-DD&horario=HH:mm
    const parametros = this.route.snapshot.queryParamMap;
    this.form.patchValue({ data: parametros.get('data') ?? '', horario: parametros.get('horario') ?? '' });
    this.carregarOpcoes();
  }

  carregarOpcoes(): void {
    this.carregando.set(true);
    this.erroCarregamento.set('');
    forkJoin({
      clientes: this.pessoaService.listarPessoas(),
      procedimentos: this.procedimentoService.listar()
    }).pipe(
      finalize(() => this.carregando.set(false))
    ).subscribe({
      next: ({ clientes, procedimentos }) => {
        this.clientes.set([...clientes].sort((a, b) => a.nome.localeCompare(b.nome)));
        this.procedimentos.set([...procedimentos].sort((a, b) => a.nome.localeCompare(b.nome)));
      },
      error: () => this.erroCarregamento.set('Não foi possível carregar clientes e procedimentos.')
    });
  }

  estaSelecionado(id: string): boolean {
    return this.form.controls.procedimentoIds.value.includes(id);
  }

  alternarProcedimento(id: string): void {
    const controle = this.form.controls.procedimentoIds;
    const atuais = controle.value;
    controle.setValue(atuais.includes(id) ? atuais.filter(atual => atual !== id) : [...atuais, id]);
    controle.markAsTouched();
  }

  /** Campo inválido que o usuário já mexeu: borda vermelha e mensagem. */
  invalido(campo: 'clienteId' | 'data' | 'horario' | 'procedimentoIds'): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && controle.touched;
  }

  onSubmit(): void {
    this.sucesso.set('');
    this.erro.set('');

    if (this.form.invalid || this.passaDoFechamento()) {
      this.form.markAllAsTouched();
      this.erro.set('Corrija os campos destacados em vermelho.');
      return;
    }

    this.salvando.set(true);
    this.agendamentoService.agendar(this.form.getRawValue()).pipe(
      finalize(() => this.salvando.set(false))
    ).subscribe({
      next: (agendamento) => {
        this.sucesso.set(this.resumo(agendamento));
        this.ultimoAgendamento.set(agendamento);
        // mantém cliente e data para agendar o próximo atendimento mais rápido
        this.form.patchValue({ horario: '', procedimentoIds: [] });
        this.form.controls.horario.markAsUntouched();
        this.form.controls.procedimentoIds.markAsUntouched();
      },
      error: (erro: HttpErrorResponse) => this.erro.set(mensagemDeErro(erro))
    });
  }

  private resumo(agendamento: Agendamento): string {
    const [ano, mes, dia] = agendamento.data.split('-');
    return `Agendado! ${agendamento.clienteNome} em ${dia}/${mes}/${ano}, `
      + `das ${agendamento.horarioInicio} às ${agendamento.horarioFim}.`;
  }
}
