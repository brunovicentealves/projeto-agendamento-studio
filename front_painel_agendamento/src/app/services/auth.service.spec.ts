import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { AuthResponse } from '../models/auth.model';

describe('AuthService', () => {
  const API = '/api/auth';

  let service: AuthService;
  let http: HttpTestingController;

  const resposta: AuthResponse = {
    accessToken: 'access-1', tokenType: 'Bearer', expiresIn: 900000,
    username: 'user', email: 'user@example.com', role: 'ROLE_USER'
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('login manda withCredentials (para receber o cookie) e guarda o access token', () => {
    service.login({ username: 'user', password: 'user123' }).subscribe();

    const req = http.expectOne(`${API}/login`);
    expect(req.request.withCredentials).toBeTrue();
    req.flush(resposta);

    expect(service.getToken()).toBe('access-1');
    expect(service.isLoggedIn()).toBeTrue();
  });

  it('renovarToken troca o access token guardado', () => {
    let novo = '';
    service.renovarToken().subscribe(token => novo = token);

    const req = http.expectOne(`${API}/refresh`);
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBeTrue();
    req.flush({ ...resposta, accessToken: 'access-2' });

    expect(novo).toBe('access-2');
    expect(service.getToken()).toBe('access-2');
  });

  it('depois que uma renovação termina, a próxima chama a API de novo', () => {
    service.renovarToken().subscribe();
    http.expectOne(`${API}/refresh`).flush(resposta);

    service.renovarToken().subscribe();
    http.expectOne(`${API}/refresh`).flush(resposta);
  });

  it('logout revoga na API e limpa o navegador mesmo se a API falhar', () => {
    localStorage.setItem('token', 'access-1');
    localStorage.setItem('user', JSON.stringify(resposta));

    service.logout();

    const req = http.expectOne(`${API}/logout`);
    expect(req.request.withCredentials).toBeTrue();
    expect(service.isLoggedIn()).toBeFalse();
    req.flush(null, { status: 500, statusText: 'Erro' });
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('redefinirSenha manda o token do link e limpa a sessão antiga do navegador', () => {
    localStorage.setItem('token', 'access-1');

    service.redefinirSenha('token-do-link', 'nova12345').subscribe();

    const req = http.expectOne(`${API}/senha/redefinir`);
    expect(req.request.body).toEqual({ token: 'token-do-link', novaSenha: 'nova12345' });
    req.flush(null);
    expect(service.isLoggedIn()).toBeFalse();
  });
});
