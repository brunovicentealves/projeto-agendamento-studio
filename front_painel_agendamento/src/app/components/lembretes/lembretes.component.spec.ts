import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { Lembrete } from '../../models/lembrete.model';
import { LembreteService } from '../../services/lembrete.service';
import { LembretesComponent } from './lembretes.component';

describe('LembretesComponent', () => {
  let fixture: ComponentFixture<LembretesComponent>;
  let service: jasmine.SpyObj<LembreteService>;

  const lembrete = (clienteId: string, telefone: string | null): Lembrete => ({
    clienteId, clienteNome: `Maria ${clienteId}`, telefone,
    agendamentos: [{
      id: clienteId, clienteId, clienteNome: `Maria ${clienteId}`,
      procedimentos: [{ id: 'p1', nome: 'Manicure', valor: 50, duracaoMinutos: 30 }],
      data: '2027-01-01', horarioInicio: '14:00', horarioFim: '14:30', duracaoTotalMinutos: 30, valorTotal: 50,
      usuarioLogin: 'recepcao', status: 'AGENDADO', dataCriacao: ''
    }]
  });

  const tela = (): HTMLElement => {
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  function iniciar(): void {
    fixture = TestBed.createComponent(LembretesComponent);
    fixture.detectChanges();
  }

  beforeEach(() => {
    jasmine.clock().install().mockDate(new Date(2026, 11, 31, 22, 0)); // 31/12: amanhã vira o ano
    service = jasmine.createSpyObj<LembreteService>('LembreteService', ['lembretesDoDia']);
    service.lembretesDoDia.and.returnValue(of([lembrete('a', '(51) 99553-5549'), lembrete('b', null)]));
    TestBed.configureTestingModule({
      declarations: [LembretesComponent],
      providers: [{ provide: LembreteService, useValue: service }],
      schemas: [NO_ERRORS_SCHEMA]
    });
  });

  afterEach(() => jasmine.clock().uninstall());

  it('busca o dia seguinte e lista as clientes', () => {
    iniciar();

    expect(service.lembretesDoDia).toHaveBeenCalledOnceWith('2027-01-01');
    expect(tela().querySelector('#resumo-lembretes')?.textContent).toBe('01/01 · 2 clientes');
    expect(tela().querySelectorAll('li').length).toBe(2);
  });

  it('o botão leva ao WhatsApp em nova aba com a mesma mensagem mostrada na tela', () => {
    iniciar();

    const botao = tela().querySelector<HTMLAnchorElement>('.botao-whatsapp')!;
    const url = new URL(botao.href);
    expect(url.origin + url.pathname).toBe('https://wa.me/5551995535549');
    expect(url.searchParams.get('text')).toBe(tela().querySelector('.lembrete-mensagem')!.textContent);
    expect(botao.target).toBe('_blank');
  });

  it('cliente sem telefone aparece com aviso e sem botão', () => {
    iniciar();

    const linha = tela().querySelectorAll('li')[1];
    expect(linha.querySelector('.botao-whatsapp')).toBeNull();
    expect(linha.querySelector('.lembrete-sem-telefone')).not.toBeNull();
  });

  it('marca só a cliente cujo WhatsApp foi aberto', () => {
    iniciar();
    const botao = tela().querySelector<HTMLAnchorElement>('.botao-whatsapp')!;
    botao.addEventListener('click', evento => evento.preventDefault()); // não abre aba no teste

    botao.click();

    expect(tela().querySelectorAll('.lembrete-aberto').length).toBe(1);
    expect(botao.textContent).toContain('Abrir de novo');
  });

  it('sem ninguém amanhã, avisa que a lista está vazia', () => {
    service.lembretesDoDia.and.returnValue(of([]));
    iniciar();

    expect(tela().textContent).toContain('Nenhuma cliente com horário marcado para amanhã.');
  });

  it('no erro mostra a mensagem (não "lista vazia") e tenta de novo', () => {
    service.lembretesDoDia.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    iniciar();
    expect(tela().querySelector('.alert-danger')?.textContent).toContain('Não foi possível falar com o servidor');
    expect(tela().textContent).not.toContain('Nenhuma cliente');

    service.lembretesDoDia.and.returnValue(of([lembrete('a', '(51) 99553-5549')]));
    tela().querySelector<HTMLButtonElement>('.alert-danger button')!.click();

    expect(tela().querySelector('.alert-danger')).toBeNull();
    expect(tela().querySelectorAll('li').length).toBe(1);
  });

  it('Atualizar depois da meia-noite passa para o novo "amanhã" e zera os já abertos', () => {
    iniciar();
    fixture.componentInstance.marcarAberto('a');
    jasmine.clock().mockDate(new Date(2027, 0, 1, 8, 0));

    tela().querySelector<HTMLButtonElement>('#botao-atualizar')!.click();

    expect(service.lembretesDoDia.calls.mostRecent().args).toEqual(['2027-01-02']);
    expect(fixture.componentInstance.abertos().size).toBe(0);
  });
});
