import { TestBed } from '@angular/core/testing';
import { HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';
import { AuthResponse } from '../models/auth.model';

describe('AuthInterceptor', () => {
  const API = 'http://localhost:8082/api/agendamentos/meus';
  const REFRESH = 'http://localhost:8080/api/auth/refresh';

  let http: HttpClient;
  let backend: HttpTestingController;
  let router: jasmine.SpyObj<Router>;

  const renovado = (token: string): AuthResponse => ({
    accessToken: token, tokenType: 'Bearer', expiresIn: 900000,
    username: 'user', email: 'user@example.com', role: 'ROLE_USER'
  });

  beforeEach(() => {
    localStorage.clear();
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
        { provide: Router, useValue: router }
      ]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    localStorage.clear();
  });

  it('envia o access token no header Authorization', () => {
    localStorage.setItem('token', 'access-1');

    http.get(API).subscribe();

    const req = backend.expectOne(API);
    expect(req.request.headers.get('Authorization')).toBe('Bearer access-1');
    req.flush([]);
  });

  it('no 401 renova pelo cookie e repete a chamada com o token novo', () => {
    localStorage.setItem('token', 'access-vencido');
    let resposta: unknown;

    http.get(API).subscribe(r => resposta = r);

    backend.expectOne(API).flush(null, { status: 401, statusText: 'Unauthorized' });
    const refresh = backend.expectOne(REFRESH);
    expect(refresh.request.withCredentials).toBeTrue();
    expect(refresh.request.headers.has('Authorization')).toBeFalse();
    refresh.flush(renovado('access-novo'));

    const repetida = backend.expectOne(API);
    expect(repetida.request.headers.get('Authorization')).toBe('Bearer access-novo');
    repetida.flush(['ok']);

    expect(resposta).toEqual(['ok']);
    expect(localStorage.getItem('token')).toBe('access-novo');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('duas chamadas com 401 ao mesmo tempo fazem uma renovação só', () => {
    localStorage.setItem('token', 'access-vencido');

    http.get(`${API}?a=1`).subscribe();
    http.get(`${API}?b=2`).subscribe();

    backend.expectOne(`${API}?a=1`).flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${API}?b=2`).flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(REFRESH).flush(renovado('access-novo'));

    backend.expectOne(`${API}?a=1`).flush([]);
    backend.expectOne(`${API}?b=2`).flush([]);
  });

  it('se a renovação falhar, encerra a sessão e volta para o login', () => {
    localStorage.setItem('token', 'access-vencido');
    localStorage.setItem('user', '{"username":"user"}');
    let status = 0;

    http.get(API).subscribe({ error: e => status = e.status });

    backend.expectOne(API).flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(REFRESH).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('não tenta renovar outros erros', () => {
    localStorage.setItem('token', 'access-1');
    let status = 0;

    http.get(API).subscribe({ error: e => status = e.status });
    backend.expectOne(API).flush(null, { status: 422, statusText: 'Unprocessable' });

    expect(status).toBe(422);
    backend.expectNone(REFRESH);
  });

  it('o login não leva token nem tenta renovar no 401', () => {
    localStorage.setItem('token', 'access-antigo');
    const login = 'http://localhost:8080/api/auth/login';
    let status = 0;

    http.post(login, {}).subscribe({ error: e => status = e.status });

    const req = backend.expectOne(login);
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    backend.expectNone(REFRESH);
  });
});
