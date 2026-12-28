import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { RedefinirSenhaComponent } from './redefinir-senha.component';

describe('RedefinirSenhaComponent', () => {
  let fixture: ComponentFixture<RedefinirSenhaComponent>;
  let auth: jasmine.SpyObj<AuthService>;

  function abrir(fragment: string | null): void {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['redefinirSenha']);
    TestBed.configureTestingModule({
      declarations: [RedefinirSenhaComponent],
      imports: [CommonModule, ReactiveFormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: ActivatedRoute, useValue: { snapshot: { fragment } } }
      ]
    });
    fixture = TestBed.createComponent(RedefinirSenhaComponent);
    fixture.detectChanges();
  }

  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  function salvar(senha: string, confirmacao: string): void {
    fixture.componentInstance.form.setValue({ senha, confirmacao });
    fixture.componentInstance.form.markAllAsTouched();
    fixture.componentInstance.onSubmit();
    fixture.detectChanges();
  }

  it('envia o token do link com a nova senha e mostra o caminho para o login', () => {
    abrir('token=abc-123_x');
    auth.redefinirSenha.and.returnValue(of(undefined));

    salvar('nova12345', 'nova12345');

    expect(auth.redefinirSenha).toHaveBeenCalledOnceWith('abc-123_x', 'nova12345');
    expect(texto()).toContain('Senha alterada!');
    expect(fixture.nativeElement.querySelector('a.btn').getAttribute('href')).toBe('/login');
  });

  it('avisa quando as senhas são diferentes e não chama a API', () => {
    abrir('token=abc');

    salvar('nova12345', 'outra12345');

    expect(texto()).toContain('As senhas não são iguais.');
    expect(auth.redefinirSenha).not.toHaveBeenCalled();
  });

  it('mostra o erro da API quando o link venceu', () => {
    abrir('token=abc');
    auth.redefinirSenha.and.returnValue(throwError(() => ({ error: { mensagem: 'Este link venceu' } })));

    salvar('nova12345', 'nova12345');

    expect(texto()).toContain('Este link venceu');
  });

  it('sem token no endereço, orienta a pedir outro link', () => {
    abrir(null);

    expect(texto()).toContain('Este link está incompleto');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });
});
