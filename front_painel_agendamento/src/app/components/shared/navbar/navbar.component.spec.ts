import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { DialogoDirective } from '../../../shared/dialogo.directive';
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
      declarations: [NavbarComponent, TelaVaziaComponent, DialogoDirective],
      imports: [RouterModule.forRoot([
        {
          path: 'agendamentos/novo', component: TelaVaziaComponent, title: 'Novo agendamento',
          data: { voltar: '/agendamentos/calendario', semAbas: true }
        },
        { path: '**', component: TelaVaziaComponent }
      ])],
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

  it('barra do celular tem as telas do dia a dia, e "Mais" abre o resto', () => {
    const textos = (seletor: string) =>
      Array.from(tela().querySelectorAll(seletor)).map(item => item.textContent?.trim());
    expect(textos('.aba')).toEqual(['Agenda', 'Clientes', 'Agendar', 'Lembretes', 'Mais']);
    expect(tela().querySelector('.folha')).toBeNull();

    tela().querySelector<HTMLButtonElement>('button.aba')!.click();
    expect(textos('.opcao')).toEqual(['Procedimentos', 'Dashboard', 'Sair']);

    tela().querySelector<HTMLAnchorElement>('a.opcao')!.click();
    expect(tela().querySelector('.folha')).toBeNull();
  });

  it('no celular, "Mais" fica destacado nas telas que estão dentro dele', async () => {
    await router.navigateByUrl('/procedimentos');
    expect(tela().querySelector('.aba.active')?.textContent?.trim()).toBe('Mais');
  });

  it('no celular, a rota define o título, a seta de voltar e se a barra de baixo aparece', async () => {
    await router.navigateByUrl('/agendamentos/novo');
    expect(tela().querySelector('.titulo')?.textContent).toBe('Novo agendamento');
    expect(tela().querySelector('[aria-label="Voltar"]')?.getAttribute('href')).toBe('/agendamentos/calendario');
    expect(tela().querySelector('.abas')).toBeNull();

    await router.navigateByUrl('/clientes');
    expect(tela().querySelector('[aria-label="Voltar"]')).toBeNull();
    expect(tela().querySelector('.abas')).not.toBeNull();
  });

  it('sai e volta para o login', () => {
    const navegar = spyOn(router, 'navigate').and.resolveTo(true);
    tela().querySelector<HTMLButtonElement>('.sair')!.click();

    expect(auth.logout).toHaveBeenCalled();
    expect(navegar).toHaveBeenCalledOnceWith(['/login']);
  });
});
