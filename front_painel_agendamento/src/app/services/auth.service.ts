import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, finalize, map, shareReplay, tap } from 'rxjs';
import { AuthResponse, LoginRequest, MensagemResponse } from '../models/auth.model';

/**
 * Sessão do usuário.
 * - access token (15 min): guardado no navegador e enviado pelo AuthInterceptor;
 * - refresh token (1 dia): fica num cookie HttpOnly que o JavaScript não lê.
 *   Por isso as chamadas de login, renovação e logout vão com withCredentials.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = '/api/auth';
  private readonly comCookie = { withCredentials: true };
  private readonly currentUserSubject = new BehaviorSubject<AuthResponse | null>(null);

  /** Renovação em andamento: várias chamadas com 401 ao mesmo tempo esperam a mesma renovação. */
  private renovacao$: Observable<string> | null = null;

  constructor(private http: HttpClient) {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      this.currentUserSubject.next(JSON.parse(savedUser));
    }
  }

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials, this.comCookie).pipe(
      tap(response => this.guardarSessao(response))
    );
  }

  register(userData: unknown): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, userData, this.comCookie);
  }

  /** Pede o e-mail com o link de recuperação. A resposta é igual para e-mail cadastrado ou não. */
  pedirRecuperacaoSenha(email: string): Observable<MensagemResponse> {
    return this.http.post<MensagemResponse>(`${this.apiUrl}/senha/recuperar`, { email });
  }

  /** Troca a senha com o token do link. A API encerra as sessões abertas, então limpa a deste navegador também. */
  redefinirSenha(token: string, novaSenha: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/senha/redefinir`, { token, novaSenha }).pipe(
      tap(() => this.encerrarSessaoLocal())
    );
  }

  /**
   * Pede um access token novo usando o cookie do refresh token (que também é trocado).
   * Devolve o token novo. Se o refresh token venceu ou foi revogado, a API responde 401.
   */
  renovarToken(): Observable<string> {
    if (!this.renovacao$) {
      this.renovacao$ = this.http.post<AuthResponse>(`${this.apiUrl}/refresh`, null, this.comCookie).pipe(
        tap(response => this.guardarSessao(response)),
        map(response => response.accessToken),
        finalize(() => this.renovacao$ = null),
        shareReplay(1)
      );
    }
    return this.renovacao$;
  }

  /** Sair: avisa a API para revogar o refresh token e limpa a sessão do navegador. */
  logout(): void {
    this.http.post(`${this.apiUrl}/logout`, null, this.comCookie).subscribe({ error: () => {} });
    this.encerrarSessaoLocal();
  }

  /** Limpa só o navegador (usado quando a sessão já não vale mais na API). */
  encerrarSessaoLocal(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getCurrentUser(): Observable<AuthResponse | null> {
    return this.currentUserSubject.asObservable();
  }

  private guardarSessao(response: AuthResponse): void {
    localStorage.setItem('token', response.accessToken);
    localStorage.setItem('user', JSON.stringify(response));
    this.currentUserSubject.next(response);
  }
}
