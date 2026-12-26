import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AgendamentoService } from './agendamento.service';
import { Agendamento, AgendamentoRequest } from '../models/agendamento.model';

describe('AgendamentoService', () => {
  const API = 'http://localhost:8082/api/agendamentos';

  let service: AgendamentoService;
  let http: HttpTestingController;

  const agendamento: Agendamento = {
    id: 'ag1', clienteId: 'c1', clienteNome: 'Maria Silva',
    procedimentos: [{ id: 'p1', nome: 'Corte', valor: 80, duracaoMinutos: 45 }],
    data: '2026-12-16', horarioInicio: '14:00', horarioFim: '14:45',
    duracaoTotalMinutos: 45, valorTotal: 80, usuarioLogin: 'recepcao',
    status: 'AGENDADO', dataCriacao: '2026-12-13T20:48:48.642'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AgendamentoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('agendar faz POST com o corpo do pedido e devolve o agendamento criado', () => {
    const pedido: AgendamentoRequest = { clienteId: 'c1', procedimentoIds: ['p1'], data: '2026-12-16', horario: '14:00' };
    let resposta: Agendamento | undefined;

    service.agendar(pedido).subscribe(a => resposta = a);

    const req = http.expectOne(API);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(pedido);
    req.flush(agendamento, { status: 201, statusText: 'Created' });
    expect(resposta).toEqual(agendamento);
  });

  it('meusAgendamentos faz GET em /meus com inicio e fim', () => {
    let resposta: Agendamento[] | undefined;

    service.meusAgendamentos('2026-12-01', '2026-12-31').subscribe(lista => resposta = lista);

    const req = http.expectOne(r => r.url === `${API}/meus`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('inicio')).toBe('2026-12-01');
    expect(req.request.params.get('fim')).toBe('2026-12-31');
    req.flush([agendamento]);
    expect(resposta).toEqual([agendamento]);
  });

  it('agendamentosDoDia faz GET com a data e sem filtro de usuário', () => {
    let resposta: Agendamento[] | undefined;

    service.agendamentosDoDia('2026-12-16').subscribe(lista => resposta = lista);

    const req = http.expectOne(r => r.url === API);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('data')).toBe('2026-12-16');
    req.flush([agendamento]);
    expect(resposta).toEqual([agendamento]);
  });

  it('agendar repassa o erro da API para quem chamou', () => {
    let status = 0;

    service.agendar({ clienteId: 'c1', procedimentoIds: ['p1'], data: '2026-12-16', horario: '14:00' })
      .subscribe({ error: e => status = e.status });

    http.expectOne(API).flush({ status: 409, mensagem: 'Choque' }, { status: 409, statusText: 'Conflict' });
    expect(status).toBe(409);
  });

  it('cancelar faz PATCH em /{id}/cancelar e devolve o agendamento com status CANCELADO', () => {
    const cancelado: Agendamento = { ...agendamento, status: 'CANCELADO', canceladoPor: 'recepcao', dataCancelamento: '2026-12-14T10:00:00' };
    let resposta: Agendamento | undefined;

    service.cancelar('ag1').subscribe(a => resposta = a);

    const req = http.expectOne(`${API}/ag1/cancelar`);
    expect(req.request.method).toBe('PATCH');
    req.flush(cancelado);
    expect(resposta).toEqual(cancelado);
  });
});
