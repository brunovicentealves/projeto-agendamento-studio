import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Envia o access token em todas as chamadas às APIs.
 *
 * Se uma API responder 401 (o access token de 15 minutos venceu), renova a sessão
 * pelo cookie do refresh token e repete a chamada uma vez com o token novo.
 * Se a renovação também falhar (refresh token vencido ou revogado), encerra a
 * sessão e volta para a tela de login.
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(private auth: AuthService, private router: Router) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (this.isAuthEndpoint(req.url)) {
      return next.handle(req);
    }

    const token = this.auth.getToken();
    return next.handle(this.comToken(req, token)).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 401 || !token) {
          return throwError(() => error);
        }
        return this.auth.renovarToken().pipe(
          catchError(() => {
            this.auth.encerrarSessaoLocal();
            this.router.navigate(['/login']);
            return throwError(() => error);
          }),
          switchMap(novoToken => next.handle(this.comToken(req, novoToken)))
        );
      })
    );
  }

  private comToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
    return token ? req.clone({ headers: req.headers.set('Authorization', `Bearer ${token}`) }) : req;
  }

  /** Login, cadastro, renovação, logout e recuperação de senha não levam o access token nem tentam renovar. */
  private isAuthEndpoint(url: string): boolean {
    return AuthInterceptor.ENDPOINTS_DE_SESSAO.some(caminho => url.includes(caminho));
  }

  private static readonly ENDPOINTS_DE_SESSAO = [
    '/api/auth/login', '/api/auth/register', '/api/auth/refresh', '/api/auth/logout',
    '/api/auth/senha/'
  ];
}
