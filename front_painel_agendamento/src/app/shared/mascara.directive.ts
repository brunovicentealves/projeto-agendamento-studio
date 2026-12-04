import { Directive, ElementRef, HostListener, Input, inject } from '@angular/core';
import { NgControl } from '@angular/forms';
import { TipoMascara, aplicarMascara } from './mascaras';

/**
 * Aplica máscara no campo enquanto digita (e no preenchimento automático do navegador).
 * Uso: <input formControlName="cpf" appMascara="cpf">
 */
@Directive({
  standalone: false,
  selector: 'input[appMascara]'
})
export class MascaraDirective {
  @Input({ alias: 'appMascara', required: true }) tipo!: TipoMascara;

  private readonly elemento = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly controle = inject(NgControl);

  @HostListener('input')
  @HostListener('blur')
  formatar(): void {
    const atual = this.elemento.nativeElement.value;
    const formatado = aplicarMascara(this.tipo, atual);
    if (formatado !== atual || this.controle.value !== formatado) {
      this.controle.control?.setValue(formatado);
    }
  }
}
