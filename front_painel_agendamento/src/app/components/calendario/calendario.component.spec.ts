import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { CalendarioComponent } from './calendario.component';
import { AgendamentoService } from '../../services/agendamento.service';
import { Agendamento } from '../../models/agendamento.model';
import { TelaService } from '../../shared/tela.service';
import { DuracaoPipe, MoedaPipe } from '../../shared/formatadores.pipes';

describe('CalendarioComponent', () => {
  let fixture: ComponentFixture<CalendarioComponent>;
  let component: CalendarioComponent;
  let service: jasmine.SpyObj<AgendamentoService>;
  let queryParams: Record<string, string>;
  let celular: boolean;

  const agendamento = (id: string, data: string, inicio: string, fim: string): Agendamento => ({
    id, clienteId: 'c1', clienteNome: `Cliente ${id}`,
    procedimentos: [{ id: 'p1', nome: 'Corte', valor: 80, duracaoMinutos: 45 }],
    data, horarioInicio: inicio, horarioFim: fim, duracaoTotalMinutos: 45, valorTotal: 80,
    usuarioLogin: 'recepcao', status: 'AGENDADO', dataCriacao: ''
  });

  function iniciar(): void {
    fixture = TestBed.createComponent(CalendarioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  const elemento = (): HTMLElement => {
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    queryParams = { data: '2026-12-16' };
    celular = false;
    service = jasmine.createSpyObj<AgendamentoService>('AgendamentoService', ['meusAgendamentos', 'agendar', 'cancelar']);
    service.meusAgendamentos.and.returnValue(of([
      agendamento('a', '2026-12-16', '14:00', '14:45'),
      agendamento('b', '2026-12-17', '10:00', '10:45')
    ]));

    TestBed.configureTestingModule({
      declarations: [CalendarioComponent, MoedaPipe, DuracaoPipe],
      providers: [
        { provide: AgendamentoService, useValue: service },
        { provide: TelaService, useValue: { celular: () => celular } },
        { provide: ActivatedRoute, useFactory: () => ({ snapshot: { queryParamMap: convertToParamMap(queryParams) } }) }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    });
  });

  it('abre na semana da data recebida e busca só esse período', () => {
    iniciar();

    expect(service.meusAgendamentos).toHaveBeenCalledOnceWith('2026-12-14', '2026-12-20');
    expect(elemento().querySelector('#titulo-periodo')?.textContent).toContain('14 a 20 de dezembro de 2026');
    expect(elemento().querySelectorAll('.agenda-bloco').length).toBe(2);
    expect(elemento().querySelector('[data-dia="2026-12-16"] .agenda-bloco')?.textContent).toContain('Cliente a');
  });

  it('próximo, anterior e hoje buscam o período novo', () => {
    iniciar();

    component.proximo();
    expect(service.meusAgendamentos).toHaveBeenCalledWith('2026-12-21', '2026-12-27');
    component.anterior();
    component.anterior();
    expect(service.meusAgendamentos).toHaveBeenCalledWith('2026-12-07', '2026-12-13');
    component.hoje();
    expect(component.referencia()).toBe(component.diaDeHoje);
  });

  it('visão de mês busca as semanas inteiras do mês e lista os agendamentos nos dias', () => {
    iniciar();

    component.mudarVisao('mes');

    expect(service.meusAgendamentos).toHaveBeenCalledWith('2026-11-30', '2027-01-03');
    expect(elemento().querySelectorAll('.agenda-celula').length).toBe(35);
    expect(elemento().querySelector('[data-dia="2026-12-17"] .agenda-item')?.textContent).toContain('10:00 Cliente b');
  });

  it('?visao=mes abre direto no mês', () => {
    queryParams = { data: '2026-12-16', visao: 'mes' };
    iniciar();

    expect(component.visao()).toBe('mes');
    expect(service.meusAgendamentos).toHaveBeenCalledOnceWith('2026-11-30', '2027-01-03');
  });

  it('no mês, mais de 3 agendamentos no dia viram "+N mais" e o clique abre a semana', () => {
    service.meusAgendamentos.and.returnValue(of(['09:00', '10:00', '11:00', '12:00', '13:00']
      .map((hora, i) => agendamento(`x${i}`, '2026-12-16', hora, hora.replace(':00', ':30')))));
    iniciar();
    component.mudarVisao('mes');

    const celula = elemento().querySelector('[data-dia="2026-12-16"]')!;
    expect(celula.querySelectorAll('.agenda-item').length).toBe(3);
    expect(celula.textContent).toContain('+2 mais');

    component.abrirDia('2026-12-16');
    expect(component.visao()).toBe('semana');
    expect(service.meusAgendamentos).toHaveBeenCalledWith('2026-12-14', '2026-12-20');
  });

  it('clicar num agendamento abre os detalhes e fechar some com eles', () => {
    iniciar();

    (elemento().querySelector('[data-dia="2026-12-16"] .agenda-bloco') as HTMLButtonElement).click();

    const modal = elemento().querySelector('.modal');
    expect(modal?.textContent).toContain('Cliente a');
    expect(modal?.textContent).toContain('Qua, 16 de dezembro de 2026');
    expect(modal?.textContent).toContain('14:00');
    expect(modal?.textContent).toContain('Corte');
    expect(modal?.textContent).toContain('AGENDADO');
    expect(elemento().querySelector('#detalhe-valor')?.textContent).toContain('80,00');

    component.fechar();
    expect(elemento().querySelector('.modal')).toBeNull();
  });

  it('mostra o estado vazio quando não há agendamentos no período', () => {
    service.meusAgendamentos.and.returnValue(of([]));
    iniciar();

    expect(elemento().textContent).toContain('Nenhum agendamento seu neste período.');
  });

  it('mostra carregando enquanto a API não responde', () => {
    const resposta = new Subject<Agendamento[]>();
    service.meusAgendamentos.and.returnValue(resposta);
    iniciar();

    expect(component.carregando()).toBeTrue();
    expect(elemento().textContent).toContain('Carregando agenda...');
    expect(elemento().textContent).not.toContain('Nenhum agendamento');

    resposta.next([]);
    expect(component.carregando()).toBeFalse();
  });

  it('avisa quando o serviço está indisponível (503) e permite tentar de novo', () => {
    service.meusAgendamentos.and.returnValue(throwError(() => new HttpErrorResponse({ status: 503, error: null })));
    iniciar();

    expect(component.erro()).toContain('indisponível');
    expect(elemento().textContent).not.toContain('Nenhum agendamento');

    service.meusAgendamentos.and.returnValue(of([]));
    component.recarregar();
    expect(component.erro()).toBe('');
  });

  it('agendamentos sobrepostos no mesmo dia ficam lado a lado', () => {
    service.meusAgendamentos.and.returnValue(of([
      agendamento('a', '2026-12-16', '10:00', '11:00'),
      agendamento('b', '2026-12-16', '10:30', '11:30')
    ]));
    iniciar();

    const blocos = Array.from(elemento().querySelectorAll<HTMLElement>('[data-dia="2026-12-16"] .agenda-bloco'));
    expect(blocos.map(b => b.style.width)).toEqual(['50%', '50%']);
    expect(blocos.map(b => b.style.left)).toEqual(['0%', '50%']);
  });

  describe('no celular', () => {
    beforeEach(() => {
      jasmine.clock().install().mockDate(new Date(2026, 11, 16, 9, 12));
      celular = true;
    });
    afterEach(() => jasmine.clock().uninstall());

    const linhas = (): (string | undefined)[] => Array.from(elemento().querySelectorAll('.agenda-lista li'))
      .map(li => li.textContent?.replace(/\s+/g, ' ').trim());

    it('abre no dia, com a semana na faixa de cima e os horários livres de agora em diante', () => {
      iniciar();

      expect(component.visao()).toBe('dia');
      expect(service.meusAgendamentos).toHaveBeenCalledOnceWith('2026-12-14', '2026-12-20');
      expect(elemento().querySelector('#titulo-periodo')?.textContent).toBe('Hoje, Qua, 16 de dezembro de 2026');
      expect(elemento().querySelectorAll('.agenda-faixa-dia').length).toBe(7);
      expect(linhas()).toEqual([
        '09:15 Livre até 14:00 , agendar neste horário',
        '14:00Cliente a Corte, até 14:45',
        '14:45 Livre até 20:00 , agendar neste horário'
      ]);
    });

    it('trocar de dia pela faixa não busca de novo na API', () => {
      iniciar();
      elemento().querySelector<HTMLButtonElement>('.agenda-faixa [data-dia="2026-12-17"]')!.click();

      expect(linhas()[1]).toBe('10:00Cliente b Corte, até 10:45');
      expect(service.meusAgendamentos).toHaveBeenCalledTimes(1);
    });

    it('dia que já passou não oferece horário livre', () => {
      queryParams = { data: '2026-12-15' };
      iniciar();

      expect(linhas()).toEqual([]);
      expect(elemento().textContent).toContain('Nenhum agendamento seu neste dia.');
    });

    it('no mês, tocar no dia abre a lista dele', () => {
      iniciar();
      component.mudarVisao('mes');
      elemento().querySelector<HTMLButtonElement>('[data-dia="2026-12-17"] .agenda-numero')!.click();

      expect(component.visao()).toBe('dia');
      expect(component.referencia()).toBe('2026-12-17');
    });
  });

  describe('cancelamento', () => {
    // "hoje" fixo em 15/12/2026: os agendamentos de exemplo (16 e 17/12) ainda podem ser cancelados
    beforeEach(() => jasmine.clock().install().mockDate(new Date(2026, 11, 15, 10, 0)));
    afterEach(() => jasmine.clock().uninstall());

    const abrirDetalhes = () => {
      iniciar();
      component.abrir(component.agendamentos()[0]);
    };
    const cancelado = (): Agendamento => ({
      ...agendamento('a', '2026-12-16', '14:00', '14:45'),
      status: 'CANCELADO', canceladoPor: 'recepcao', dataCancelamento: '2026-12-15T09:30:00'
    });

    it('agendamento AGENDADO mostra o botão Cancelar e o selo roxo (primary)', () => {
      abrirDetalhes();

      expect(elemento().querySelector('#botao-cancelar')).not.toBeNull();
      expect(elemento().querySelector('.modal .badge')?.classList).toContain('text-bg-primary');
    });

    it('pede confirmação antes de cancelar e "Voltar" desiste sem chamar a API', () => {
      abrirDetalhes();

      (elemento().querySelector('#botao-cancelar') as HTMLButtonElement).click();
      expect(elemento().querySelector('#confirmar-cancelamento')?.textContent).toContain('não será apagado');
      expect(service.cancelar).not.toHaveBeenCalled();

      component.desistirDoCancelamento();
      expect(elemento().querySelector('#confirmar-cancelamento')).toBeNull();
      expect(service.cancelar).not.toHaveBeenCalled();
    });

    it('confirmar cancela na API, mantém o agendamento na agenda e o selo fica vermelho', () => {
      service.cancelar.and.returnValue(of(cancelado()));
      abrirDetalhes();

      component.pedirCancelamento();
      (elemento().querySelector('#botao-confirmar-cancelamento') as HTMLButtonElement).click();

      expect(service.cancelar).toHaveBeenCalledOnceWith('a');
      const badge = elemento().querySelector('.modal .badge')!;
      expect(badge.textContent).toContain('CANCELADO');
      expect(badge.classList).toContain('text-bg-danger');
      expect(elemento().querySelector('#botao-cancelar')).toBeNull();
      expect(elemento().querySelector('#detalhe-cancelamento')?.textContent).toContain('15/12/2026 às 09:30 por recepcao');
      // continua na grade (histórico), riscado
      expect(component.agendamentos().length).toBe(2);
      expect(elemento().querySelector('[data-dia="2026-12-16"] .agenda-bloco')?.classList).toContain('agenda-cancelado');
    });

    it('erro da API aparece no modal e o agendamento continua AGENDADO', () => {
      service.cancelar.and.returnValue(throwError(() => new HttpErrorResponse({
        status: 422, error: { mensagem: 'Só é possível cancelar um agendamento com status AGENDADO. Status atual: CANCELADO.' }
      })));
      abrirDetalhes();

      component.pedirCancelamento();
      component.confirmarCancelamento(component.selecionado()!);

      expect(elemento().querySelector('#erro-cancelamento')?.textContent).toContain('Status atual: CANCELADO');
      expect(component.selecionado()?.status).toBe('AGENDADO');
      expect(component.cancelando()).toBeFalse();
    });

    it('no próprio dia do agendamento ainda mostra o botão Cancelar', () => {
      jasmine.clock().mockDate(new Date(2026, 11, 16, 22, 0));
      abrirDetalhes();

      expect(elemento().querySelector('#botao-cancelar')).not.toBeNull();
    });

    it('depois que a data do agendamento passou, esconde o botão Cancelar', () => {
      jasmine.clock().mockDate(new Date(2026, 11, 17, 8, 0));
      abrirDetalhes();

      expect(component.podeCancelar(component.selecionado()!)).toBeFalse();
      expect(elemento().querySelector('#botao-cancelar')).toBeNull();
      expect(elemento().querySelector('.modal .badge')?.textContent).toContain('AGENDADO');
    });

    it('não fecha o modal enquanto o cancelamento está em andamento', () => {
      service.cancelar.and.returnValue(new Subject<Agendamento>());
      abrirDetalhes();

      component.confirmarCancelamento(component.selecionado()!);
      component.fechar();

      expect(component.selecionado()).not.toBeNull();
    });
  });
});
