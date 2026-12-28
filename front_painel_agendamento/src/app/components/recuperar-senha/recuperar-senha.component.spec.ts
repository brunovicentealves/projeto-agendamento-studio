import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { RecuperarSenhaComponent } from './recuperar-senha.component';

describe('RecuperarSenhaComponent', () => {
  let fixture: ComponentFixture<RecuperarSenhaComponent>;
  let auth: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['pedirRecuperacaoSenha']);
    TestBed.configureTestingModule({
      declarations: [RecuperarSenhaComponent],
      imports: [CommonModule, ReactiveFormsModule, RouterModule.forRoot([])],
      providers: [{ provide: AuthService, useValue: auth }]
    });
    fixture = TestBed.createComponent(RecuperarSenhaComponent);
    fixture.detectChanges();
  });

  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  function enviar(email: string): void {
    fixture.componentInstance.form.setValue({ email });
    fixture.componentInstance.onSubmit();
    fixture.detectChanges();
  }

  it('mostra a mensagem da API no lugar do formulário', () => {
    auth.pedirRecuperacaoSenha.and.returnValue(of({ mensagem: 'Se este e-mail estiver cadastrado...' }));

    enviar('maria@email.com');

    expect(auth.pedirRecuperacaoSenha).toHaveBeenCalledOnceWith('maria@email.com');
    expect(texto()).toContain('Se este e-mail estiver cadastrado...');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('não chama a API com e-mail inválido', () => {
    enviar('maria');
    expect(auth.pedirRecuperacaoSenha).not.toHaveBeenCalled();
  });

  it('mostra o erro da API e deixa tentar de novo', () => {
    auth.pedirRecuperacaoSenha.and.returnValue(throwError(() => ({ error: { mensagem: 'E-mail não configurado' } })));

    enviar('maria@email.com');

    expect(texto()).toContain('E-mail não configurado');
    expect(fixture.componentInstance.enviando()).toBeFalse();
  });
});
