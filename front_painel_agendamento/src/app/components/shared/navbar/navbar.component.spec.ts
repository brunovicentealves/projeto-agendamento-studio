import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { NavbarComponent } from './navbar.component';

@Component({ standalone: false, template: '' })
class TelaVaziaComponent {}

describe('NavbarComponent', () => {
  let fixture: ComponentFixture<NavbarComponent>;
  let auth: jasmine.SpyObj<AuthService>;
  let router: Router;

  const tela = (): HTMLElement => {
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
  const ativos = (): (string | undefined)[] =>
    Array.from(tela().querySelectorAll('.item.active')).map(item => item.textContent?.trim());

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['getCurrentUser', 'logout']);
    auth.getCurrentUser.and.returnValue(of({
      accessToken: '', tokenType: 'Bearer', expiresIn: 0, username: 'juliana', email: '', role: ''
    }));
    TestBed.configureTestingModule({
      declarations: [NavbarComponent, TelaVaziaComponent],
      imports: [RouterModule.forRoot([{ path: '**', component: TelaVaziaComponent }])],
      providers: [{ provide: AuthService, useValue: auth }]
    });
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(NavbarComponent);
  });

  it('mostra o usuário logado e todas as telas', () => {
    expect(tela().querySelector('.usuario strong')?.textContent).toBe('juliana');
    expect(Array.from(tela().querySelectorAll('a.item')).map(a => a.getAttribute('href'))).toEqual([
      '/agendamentos/calendario', '/agendamentos/novo', '/agendamentos/lembretes',
      '/clientes', '/procedimentos', '/dashboard'
    ]);
  });

  it('destaca só o item da tela atual, inclusive nas telas de cadastro', async () => {
    await router.navigateByUrl('/agendamentos/calendario');
    expect(ativos()).toEqual(['Minha agenda']);

    await router.navigateByUrl('/cadastro-pessoa?id=1');
    expect(ativos()).toEqual(['Clientes']);
  });

  it('recolhe e expande o menu lateral', () => {
    const botao = tela().querySelector<HTMLButtonElement>('[aria-label="Recolher menu"]')!;

    botao.click();
    expect(tela().querySelector('.menu')?.classList).toContain('recolhido');
    expect(botao.getAttribute('aria-label')).toBe('Expandir menu');

    botao.click();
    expect(tela().querySelector('.menu')?.classList).not.toContain('recolhido');
  });

  it('fecha o menu do celular ao escolher uma tela', () => {
    tela().querySelector<HTMLButtonElement>('[aria-label="Abrir menu"]')!.click();
    expect(tela().querySelector('.menu')?.classList).toContain('aberto');

    tela().querySelector<HTMLAnchorElement>('a.item')!.click();
    expect(tela().querySelector('.menu')?.classList).not.toContain('aberto');
  });

  it('sai e volta para o login', () => {
    const navegar = spyOn(router, 'navigate').and.resolveTo(true);
    tela().querySelector<HTMLButtonElement>('.sair')!.click();

    expect(auth.logout).toHaveBeenCalled();
    expect(navegar).toHaveBeenCalledOnceWith(['/login']);
  });
});
