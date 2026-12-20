import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Subject, of, throwError } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { EstatisticaService } from '../../services/estatistica.service';
import { EstatisticaMensal, FaturamentoMensal } from '../../models/estatistica.model';
import { MoedaPipe } from '../../shared/formatadores.pipes';

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let component: DashboardComponent;
  let service: jasmine.SpyObj<EstatisticaService>;

  const estatistica = (mes: string, cancelamentos: number, realizados: number, previstos = 0): EstatisticaMensal => ({
    mes, totalCancelamentos: cancelamentos, totalProcedimentosRealizados: realizados, totalProcedimentosPrevistos: previstos,
    dias: [
      { data: `${mes}-01`, cancelamentos, procedimentosRealizados: realizados },
      { data: `${mes}-02`, cancelamentos: 0, procedimentosRealizados: 0 }
    ]
  });

  const faturamento = (mes: string, realizado: number, previsto = 0, atendimentos = 2): FaturamentoMensal => ({
    mes, usuarioLogin: 'recepcao', totalRealizado: realizado, totalPrevisto: previsto, atendimentosRealizados: atendimentos,
    dias: [
      { data: `${mes}-01`, valor: realizado },
      { data: `${mes}-02`, valor: 0 }
    ]
  });

  const elemento = (): HTMLElement => {
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
  const texto = (seletor: string): string => elemento().querySelector(seletor)?.textContent?.trim() ?? '';

  function iniciar(): void {
    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(() => {
    service = jasmine.createSpyObj<EstatisticaService>('EstatisticaService', ['mensal', 'meuFaturamento', 'mesesComAgendamentos']);
    service.meuFaturamento.and.callFake((mes?: string) => of(mes === '2026-10' ? faturamento('2026-10', 80) : faturamento('2026-12', 250.5, 90)));
    service.mensal.and.callFake((mes?: string) => of(mes === '2026-10' ? estatistica('2026-10', 1, 9) : estatistica('2026-12', 2, 5, 3)));
    service.mesesComAgendamentos.and.returnValue(of(['2026-12', '2026-10']));

    TestBed.configureTestingModule({
      declarations: [DashboardComponent, MoedaPipe],
      imports: [FormsModule],
      providers: [{ provide: EstatisticaService, useValue: service }],
      schemas: [NO_ERRORS_SCHEMA]
    });
  });

  it('abre no mês atual (decidido pela API) com os totais', () => {
    iniciar();

    expect(service.mensal).toHaveBeenCalledOnceWith(undefined);
    expect(texto('#nome-mes')).toBe('dezembro de 2026');
    expect(texto('#total-cancelamentos')).toBe('2');
    expect(texto('#total-realizados')).toBe('5');
    expect(texto('#total-previstos')).toContain('mais 3 previstos até o fim do mês');
  });

  it('o seletor lista os meses com agendamentos e troca o mês exibido', fakeAsync(() => {
    iniciar();
    tick();
    const seletor = elemento().querySelector('#seletor-mes') as HTMLSelectElement;
    expect(Array.from(seletor.options).map(o => o.textContent?.trim())).toEqual(['dezembro de 2026', 'outubro de 2026']);
    expect(seletor.value).toBe('2026-12');

    seletor.value = '2026-10';
    seletor.dispatchEvent(new Event('change'));
    tick();

    expect(service.mensal).toHaveBeenCalledWith('2026-10');
    expect(texto('#nome-mes')).toBe('outubro de 2026');
    expect(texto('#total-cancelamentos')).toBe('1');
    expect(texto('#total-realizados')).toBe('9');
    expect(elemento().querySelector('#total-previstos')).toBeNull();
  }));

  it('mês atual sem agendamentos ainda aparece no seletor', () => {
    service.mesesComAgendamentos.and.returnValue(of(['2026-10']));
    iniciar();

    expect(component.opcoes()).toEqual(['2026-12', '2026-10']);
  });

  it('a tabela lista só os dias com movimento', () => {
    iniciar();

    const linhas = elemento().querySelectorAll('.painel-tabela tbody tr');
    expect(linhas.length).toBe(1);
    expect(Array.from(linhas[0].querySelectorAll('td')).map(td => td.textContent?.trim())).toEqual(['01/12', 'R$\u00a0250,50', '2', '5']);
  });

  it('erro na API mostra aviso e "Tentar de novo" busca o mesmo mês', () => {
    service.mensal.and.returnValue(throwError(() => new Error('fora do ar')));
    iniciar();
    expect(texto('.alert-danger span')).toContain('Não foi possível carregar os números do mês');

    service.mensal.and.returnValue(of(estatistica('2026-12', 2, 5)));
    (elemento().querySelector('.alert-danger button') as HTMLButtonElement).click();

    expect(service.mensal).toHaveBeenCalledTimes(2);
    expect(service.mensal.calls.mostRecent().args).toEqual([undefined]);
    expect(elemento().querySelector('.alert-danger')).toBeNull();
    expect(texto('#total-realizados')).toBe('5');
  });

  it('se a lista de meses falhar, o dashboard funciona só com o mês exibido', () => {
    service.mesesComAgendamentos.and.returnValue(throwError(() => new Error('fora do ar')));
    iniciar();

    expect(component.opcoes()).toEqual(['2026-12']);
    expect(elemento().querySelector('.alert-danger')).toBeNull();
  });

  it('trocar de mês rápido cancela a busca anterior', () => {
    const lenta = new Subject<EstatisticaMensal>();
    service.mensal.and.returnValues(of(estatistica('2026-12', 2, 5)), lenta, of(estatistica('2026-10', 1, 9)));
    iniciar();

    component.escolherMes('2026-11');
    component.escolherMes('2026-10');
    lenta.next(estatistica('2026-11', 7, 7));

    expect(texto('#nome-mes')).toBe('outubro de 2026');
  });

  it('mostra o faturamento do usuário logado no mês, com o previsto', () => {
    iniciar();

    expect(service.meuFaturamento).toHaveBeenCalledOnceWith(undefined);
    expect(texto('#total-faturamento')).toBe('R$\u00a0250,50');
    expect(texto('#atendimentos-faturamento')).toBe('2 atendimentos realizados');
    expect(texto('#previsto-faturamento')).toContain('mais R$\u00a090,00 previstos até o fim do mês');
  });

  it('trocar de mês busca o faturamento do mesmo mês', () => {
    iniciar();

    component.escolherMes('2026-10');

    expect(service.meuFaturamento).toHaveBeenCalledWith('2026-10');
    expect(texto('#total-faturamento')).toBe('R$\u00a080,00');
    expect(elemento().querySelector('#previsto-faturamento')).toBeNull();
  });

  it('erro no faturamento mostra o aviso de erro', () => {
    service.meuFaturamento.and.returnValue(throwError(() => new Error('fora do ar')));
    iniciar();

    expect(texto('.alert-danger span')).toContain('Não foi possível carregar os números do mês');
  });
});
