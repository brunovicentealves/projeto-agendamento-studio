import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CadastroAgendamentoComponent } from './cadastro-agendamento.component';
import { dataIso } from './agendamento.validators';
import { AgendamentoService } from '../../services/agendamento.service';
import { PessoaService } from '../../services/pessoa.service';
import { ProcedimentoService } from '../../services/procedimento.service';
import { DuracaoPipe, MoedaPipe } from '../../shared/formatadores.pipes';
import { Agendamento } from '../../models/agendamento.model';
import { Procedimento } from '../../models/procedimento.model';

describe('CadastroAgendamentoComponent', () => {
  let fixture: ComponentFixture<CadastroAgendamentoComponent>;
  let component: CadastroAgendamentoComponent;
  let agendamentoService: jasmine.SpyObj<AgendamentoService>;
  let pessoaService: jasmine.SpyObj<PessoaService>;
  let procedimentoService: jasmine.SpyObj<ProcedimentoService>;

  let queryParams: Record<string, string>;

  const amanha = dataIso(new Date(Date.now() + 24 * 60 * 60 * 1000));
  const procedimentos: Procedimento[] = [
    { id: 'p1', nome: 'Corte', valor: 80, duracaoMinutos: 45, dataCadastro: '' },
    { id: 'p2', nome: 'Escova', valor: 50.5, duracaoMinutos: 30, dataCadastro: '' },
    { id: 'p3', nome: 'Progressiva', valor: 300, duracaoMinutos: 240, dataCadastro: '' }
  ];
  const criado: Agendamento = {
    id: 'ag1', clienteId: 'c1', clienteNome: 'Maria Silva',
    procedimentos: [{ id: 'p1', nome: 'Corte', valor: 80, duracaoMinutos: 45 }],
    data: '2026-12-16', horarioInicio: '14:00', horarioFim: '14:45',
    duracaoTotalMinutos: 45, valorTotal: 80, usuarioLogin: 'recepcao',
    status: 'AGENDADO', dataCriacao: ''
  };

  function iniciar(): void {
    fixture = TestBed.createComponent(CadastroAgendamentoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function preencherValido(): void {
    component.form.patchValue({ clienteId: 'c1', data: amanha, horario: '14:00' });
    component.alternarProcedimento('p1');
  }

  function texto(): string {
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  beforeEach(() => {
    queryParams = {};
    agendamentoService = jasmine.createSpyObj<AgendamentoService>('AgendamentoService', ['agendar', 'meusAgendamentos']);
    pessoaService = jasmine.createSpyObj<PessoaService>('PessoaService', ['listarPessoas']);
    procedimentoService = jasmine.createSpyObj<ProcedimentoService>('ProcedimentoService', ['listar']);
    pessoaService.listarPessoas.and.returnValue(of([{ id: 'c1', nome: 'Maria Silva', cpf: '529.982.247-25' }]));
    procedimentoService.listar.and.returnValue(of(procedimentos));

    TestBed.configureTestingModule({
      declarations: [CadastroAgendamentoComponent, MoedaPipe, DuracaoPipe],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: ActivatedRoute, useFactory: () => ({ snapshot: { queryParamMap: convertToParamMap(queryParams) } }) },
        { provide: AgendamentoService, useValue: agendamentoService },
        { provide: PessoaService, useValue: pessoaService },
        { provide: ProcedimentoService, useValue: procedimentoService }
      ],
      // navbar e routerLink não importam aqui
      schemas: [NO_ERRORS_SCHEMA]
    });
  });

  it('carrega clientes e procedimentos ao abrir', () => {
    iniciar();

    expect(component.clientes().length).toBe(1);
    expect(component.procedimentos().map(p => p.nome)).toEqual(['Corte', 'Escova', 'Progressiva']);
    const opcoes = fixture.nativeElement.querySelectorAll('#cliente option');
    expect(opcoes.length).toBe(2); // "Selecione" + Maria
    expect(fixture.nativeElement.querySelectorAll('input[type=checkbox]').length).toBe(3);
  });

  it('vindo de um horário livre da agenda, já abre com a data e o horário', () => {
    queryParams = { data: amanha, horario: '10:45' };
    iniciar();

    expect(component.form.getRawValue()).toEqual({ clienteId: '', data: amanha, horario: '10:45', procedimentoIds: [] });
  });

  it('o rodapé do celular mostra o total e o horário conforme a escolha', () => {
    iniciar();
    const rodape = (): string => {
      fixture.detectChanges();
      return fixture.nativeElement.querySelector('#total-celular').textContent;
    };
    expect(rodape()).toContain('Escolha os procedimentos');

    component.alternarProcedimento('p1');
    expect(rodape()).toContain('80,00');
    expect(rodape()).toContain('45min');

    component.form.patchValue({ horario: '14:00' });
    expect(rodape()).toContain('14:00 às 14:45');
  });

  it('mostra erro com opção de tentar de novo se não conseguir carregar', () => {
    procedimentoService.listar.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    iniciar();

    expect(texto()).toContain('Não foi possível carregar clientes e procedimentos.');
  });

  it('soma duração e valor dos procedimentos marcados e calcula o término', () => {
    iniciar();
    component.form.patchValue({ horario: '14:00' });
    component.alternarProcedimento('p1');
    component.alternarProcedimento('p2');

    expect(component.duracaoTotal()).toBe(75);
    expect(component.valorTotal()).toBeCloseTo(130.5);
    expect(component.horarioFim()).toBe('15:15');
    expect(texto()).toContain('1h 15min');
  });

  it('desmarcar um procedimento tira ele da conta', () => {
    iniciar();
    component.alternarProcedimento('p1');
    component.alternarProcedimento('p2');
    component.alternarProcedimento('p1');

    expect(component.form.controls.procedimentoIds.value).toEqual(['p2']);
    expect(component.duracaoTotal()).toBe(30);
  });

  it('não envia com campos obrigatórios vazios e destaca os erros', () => {
    iniciar();

    component.onSubmit();

    expect(agendamentoService.agendar).not.toHaveBeenCalled();
    expect(component.erro()).toBe('Corrija os campos destacados em vermelho.');
    expect(texto()).toContain('Escolha ao menos um procedimento.');
    expect(fixture.nativeElement.querySelector('#cliente').classList).toContain('is-invalid');
  });

  it('recusa horário fora do funcionamento e data no passado', () => {
    iniciar();
    component.form.patchValue({ data: '2020-01-01', horario: '07:00' });
    component.form.markAllAsTouched();

    expect(component.form.controls.data.hasError('dataPassada')).toBeTrue();
    expect(component.form.controls.horario.hasError('foraDoHorario')).toBeTrue();
    expect(texto()).toContain('A data não pode ser no passado.');
    expect(texto()).toContain('O salão funciona das 08:00 às 20:00.');
  });

  it('não envia se o atendimento terminar depois do fechamento', () => {
    iniciar();
    component.form.patchValue({ clienteId: 'c1', data: amanha, horario: '17:00' });
    component.alternarProcedimento('p3'); // 4h: terminaria às 21:00

    component.onSubmit();

    expect(component.passaDoFechamento()).toBeTrue();
    expect(agendamentoService.agendar).not.toHaveBeenCalled();
    expect(texto()).toContain('terminaria às 21:00');
  });

  it('não deixa marcar mais de 10 procedimentos', () => {
    iniciar();
    component.form.controls.procedimentoIds.setValue(Array.from({ length: 11 }, (_, i) => `p${i}`));

    expect(component.form.controls.procedimentoIds.hasError('muitosItens')).toBeTrue();
  });

  it('envia o pedido e mostra o resumo do agendamento criado', () => {
    agendamentoService.agendar.and.returnValue(of(criado));
    iniciar();
    preencherValido();

    component.onSubmit();

    expect(agendamentoService.agendar).toHaveBeenCalledWith(
      { clienteId: 'c1', data: amanha, horario: '14:00', procedimentoIds: ['p1'] });
    expect(component.sucesso()).toBe('Agendado! Maria Silva em 16/12/2026, das 14:00 às 14:45.');
    expect(component.ultimoAgendamento()).toEqual(criado);
    expect(texto()).toContain('Ver na agenda');
    // mantém cliente e data, limpa horário e procedimentos para o próximo
    expect(component.form.getRawValue()).toEqual({ clienteId: 'c1', data: amanha, horario: '', procedimentoIds: [] });
  });

  it('mostra a mensagem da API no choque de horário (409)', () => {
    agendamentoService.agendar.and.returnValue(throwError(() => new HttpErrorResponse({
      status: 409, error: { status: 409, mensagem: 'O cliente já tem um agendamento neste dia das 14:00 às 14:45.' }
    })));
    iniciar();
    preencherValido();

    component.onSubmit();

    expect(texto()).toContain('O cliente já tem um agendamento neste dia das 14:00 às 14:45.');
    expect(component.salvando()).toBeFalse();
  });

  it('avisa quando o cadastro está indisponível (503)', () => {
    agendamentoService.agendar.and.returnValue(throwError(() => new HttpErrorResponse({ status: 503, error: null })));
    iniciar();
    preencherValido();

    component.onSubmit();

    expect(component.erro()).toContain('indisponível');
  });
});
