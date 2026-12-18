import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EstatisticaService } from './estatistica.service';
import { EstatisticaMensal } from '../models/estatistica.model';

describe('EstatisticaService', () => {
  const API = 'http://localhost:8082/api/agendamentos/estatisticas';

  let service: EstatisticaService;
  let http: HttpTestingController;

  const estatistica: EstatisticaMensal = {
    mes: '2026-12', totalCancelamentos: 2, totalProcedimentosRealizados: 7, totalProcedimentosPrevistos: 3,
    dias: [{ data: '2026-12-01', cancelamentos: 1, procedimentosRealizados: 2 }]
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(EstatisticaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('mensal sem mês faz GET sem parâmetro (a API usa o mês atual)', () => {
    let resposta: EstatisticaMensal | undefined;
    service.mensal().subscribe(e => resposta = e);

    const req = http.expectOne(r => r.url === `${API}/mensal`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.has('mes')).toBeFalse();
    req.flush(estatistica);
    expect(resposta).toEqual(estatistica);
  });

  it('mensal com mês manda ?mes=AAAA-MM', () => {
    service.mensal('2026-11').subscribe();

    const req = http.expectOne(r => r.url === `${API}/mensal`);
    expect(req.request.params.get('mes')).toBe('2026-11');
    req.flush(estatistica);
  });

  it('mesesComAgendamentos faz GET em /meses', () => {
    let meses: string[] | undefined;
    service.mesesComAgendamentos().subscribe(m => meses = m);

    http.expectOne(`${API}/meses`).flush(['2026-12', '2026-10']);
    expect(meses).toEqual(['2026-12', '2026-10']);
  });

  it('meuFaturamento faz GET em /faturamento, com ?mes só quando informado', () => {
    service.meuFaturamento().subscribe();
    const semMes = http.expectOne(r => r.url === `${API}/faturamento`);
    expect(semMes.request.method).toBe('GET');
    expect(semMes.request.params.has('mes')).toBeFalse();
    semMes.flush({});

    service.meuFaturamento('2026-11').subscribe();
    http.expectOne(r => r.url === `${API}/faturamento` && r.params.get('mes') === '2026-11').flush({});
  });
});
