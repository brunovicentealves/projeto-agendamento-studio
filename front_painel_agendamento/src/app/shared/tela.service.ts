import { Injectable } from '@angular/core';

/** Largura até onde vale o layout de celular e tablet (a mesma dos @media em styles.css). */
const LARGURA_DO_CELULAR = '(max-width: 991.98px)';

/** Diz em que tipo de tela o sistema está aberto, para o que o CSS sozinho não resolve. */
@Injectable({
  providedIn: 'root'
})
export class TelaService {
  celular(): boolean {
    return window.matchMedia(LARGURA_DO_CELULAR).matches;
  }
}
