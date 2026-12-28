import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Directive, ElementRef, OnDestroy, inject, output } from '@angular/core';

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

/**
 * Comportamento de janela para teclado e leitor de tela: ao abrir, o foco entra nela e não sai com Tab;
 * Esc pede para fechar; ao fechar, o foco volta para o botão que a abriu.
 * Escuta o documento porque o foco cai fora da janela quando o botão clicado some (ex.: "Cancelar" vira "Sim, cancelar").
 * A página de trás não rola.
 */
@Directive({
  standalone: false,
  selector: '[appDialogo]',
  host: {
    role: 'dialog',
    'aria-modal': 'true',
    tabindex: '-1',
    '(document:keydown.escape)': 'fecharDialogo.emit()',
    '(document:keydown.tab)': 'prenderFoco($event, false)',
    '(document:keydown.shift.tab)': 'prenderFoco($event, true)'
  }
})
export class DialogoDirective implements AfterViewInit, OnDestroy {
  readonly fecharDialogo = output<void>();

  private readonly janela = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly documento = inject(DOCUMENT);
  private readonly focoAnterior = this.documento.activeElement as HTMLElement | null;

  ngAfterViewInit(): void {
    this.documento.body.classList.add('sem-rolagem');
    this.janela.focus();
  }

  ngOnDestroy(): void {
    this.documento.body.classList.remove('sem-rolagem');
    this.focoAnterior?.focus();
  }

  prenderFoco(evento: Event, voltando: boolean): void {
    const focaveis = Array.from(this.janela.querySelectorAll<HTMLElement>(FOCAVEIS));
    const primeiro = focaveis[0];
    const ultimo = focaveis[focaveis.length - 1];
    const atual = this.documento.activeElement;
    const naPonta = voltando ? atual === primeiro || atual === this.janela : atual === ultimo;
    if (naPonta || !this.janela.contains(atual)) {
      evento.preventDefault();
      (voltando ? ultimo : primeiro)?.focus();
    }
  }
}
