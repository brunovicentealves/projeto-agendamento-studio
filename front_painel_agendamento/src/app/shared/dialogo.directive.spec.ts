import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DialogoDirective } from './dialogo.directive';

@Component({
  standalone: false,
  template: `
    <button id="abrir" (click)="aberto = true">Abrir</button>
    <div *ngIf="aberto" id="janela" appDialogo (fecharDialogo)="aberto = false">
      <button id="primeiro">Um</button><button id="ultimo">Dois</button>
    </div>
  `
})
class TelaComJanelaComponent {
  aberto = false;
}

describe('DialogoDirective', () => {
  let fixture: ComponentFixture<TelaComJanelaComponent>;

  const achar = (id: string): HTMLElement => fixture.nativeElement.querySelector(`#${id}`);
  const teclar = (id: string, key: string, shiftKey = false): KeyboardEvent => {
    const evento = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
    achar(id).dispatchEvent(evento);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    return evento;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ declarations: [TelaComJanelaComponent, DialogoDirective] });
    fixture = TestBed.createComponent(TelaComJanelaComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    achar('abrir').focus();
    achar('abrir').click();
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  });

  afterEach(() => fixture.nativeElement.remove());

  it('ao abrir, leva o foco para a janela e trava a rolagem da página', () => {
    expect(document.activeElement).toBe(achar('janela'));
    expect(achar('janela').getAttribute('role')).toBe('dialog');
    expect(document.body.classList).toContain('sem-rolagem');
  });

  it('Esc fecha e devolve o foco para quem abriu', () => {
    teclar('janela', 'Escape');

    expect(achar('janela')).toBeNull();
    expect(document.activeElement).toBe(achar('abrir'));
    expect(document.body.classList).not.toContain('sem-rolagem');
  });

  it('funciona mesmo se o foco cair fora da janela', () => {
    achar('janela').blur();
    teclar('abrir', 'Tab');
    expect(document.activeElement).toBe(achar('primeiro'));

    achar('primeiro').blur();
    teclar('abrir', 'Escape');
    expect(achar('janela')).toBeNull();
  });

  it('Tab no último volta para o primeiro, e Shift+Tab no primeiro vai para o último', () => {
    achar('ultimo').focus();
    expect(teclar('ultimo', 'Tab').defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(achar('primeiro'));

    teclar('primeiro', 'Tab', true);
    expect(document.activeElement).toBe(achar('ultimo'));
  });
});
