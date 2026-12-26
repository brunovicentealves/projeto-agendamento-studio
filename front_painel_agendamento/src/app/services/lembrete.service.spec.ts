import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { Agendamento, StatusAgendamento } from '../models/agendamento.model';
import { Lembrete } from '../models/lembrete.model';
import { Pessoa } from '../models/pessoa.model';
import { AgendamentoService } from './agendamento.service';
import { LembreteService } from './lembrete.service';
import { PessoaService } from './pessoa.service';

describe('LembreteService', () => {
  let service: LembreteService;
  let agendamentos: jasmine.SpyObj<AgendamentoService>;
  let pessoas: jasmine.SpyObj<PessoaService>;

  const agendamento = (clienteId: string, horarioInicio: string, status: StatusAgendamento = 'AGENDADO'): Agendamento => ({
    id: clienteId + horarioInicio, clienteId, clienteNome: `Cliente ${clienteId}`, procedimentos: [],
    data: '2026-12-27', horarioInicio, horarioFim: '19:00', duracaoTotalMinutos: 30, valorTotal: 50,
    usuarioLogin: 'recepcao', status, dataCriacao: ''
  });

  function buscar(): Lembrete[] | undefined {
    let resposta: Lembrete[] | undefined;
    service.lembretesDoDia('2026-12-27').subscribe(lista => resposta = lista);
    return resposta;
  }

  beforeEach(() => {
    agendamentos = jasmine.createSpyObj<AgendamentoService>('AgendamentoService', ['agendamentosDoDia']);
    pessoas = jasmine.createSpyObj<PessoaService>('PessoaService', ['buscarPorId']);
    pessoas.buscarPorId.and.callFake(id => of({ id, telefone: '(51) 99553-5549' } as Pessoa));
    TestBed.configureTestingModule({
      providers: [
        { provide: AgendamentoService, useValue: agendamentos },
        { provide: PessoaService, useValue: pessoas }
      ]
    });
    service = TestBed.inject(LembreteService);
  });

  it('faz um lembrete por cliente, em ordem de horário, buscando o telefone uma vez', () => {
    agendamentos.agendamentosDoDia.and.returnValue(of([
      agendamento('b', '15:00'), agendamento('a', '10:00'), agendamento('b', '09:00')
    ]));

    const lista = buscar()!;

    expect(agendamentos.agendamentosDoDia).toHaveBeenCalledOnceWith('2026-12-27');
    expect(lista.map(l => l.clienteId)).toEqual(['b', 'a']);
    expect(lista[0].agendamentos.map(a => a.horarioInicio)).toEqual(['09:00', '15:00']);
    expect(lista[0].telefone).toBe('(51) 99553-5549');
    expect(pessoas.buscarPorId).toHaveBeenCalledTimes(2);
  });

  it('deixa cancelados e concluídos de fora', () => {
    agendamentos.agendamentosDoDia.and.returnValue(of([
      agendamento('a', '10:00', 'CANCELADO'), agendamento('b', '11:00', 'CONCLUIDO')
    ]));

    expect(buscar()).toEqual([]);
    expect(pessoas.buscarPorId).not.toHaveBeenCalled();
  });

  it('cliente que saiu do cadastro (404) continua na lista, sem telefone', () => {
    agendamentos.agendamentosDoDia.and.returnValue(of([agendamento('a', '10:00')]));
    pessoas.buscarPorId.and.returnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

    expect(buscar()![0].telefone).toBeNull();
  });

  it('cadastro fora do ar repassa o erro', () => {
    agendamentos.agendamentosDoDia.and.returnValue(of([agendamento('a', '10:00')]));
    pessoas.buscarPorId.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    let status = -1;

    service.lembretesDoDia('2026-12-27').subscribe({ error: e => status = e.status });

    expect(status).toBe(0);
  });
});
