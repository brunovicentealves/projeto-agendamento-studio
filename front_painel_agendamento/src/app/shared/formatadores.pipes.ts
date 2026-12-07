import { Pipe, PipeTransform } from '@angular/core';
import { formatarDuracao, formatarMoeda } from './formatadores';

/** {{ 150 | moeda }} -> R$ 150,00 */
@Pipe({ name: 'moeda', standalone: false })
export class MoedaPipe implements PipeTransform {
  transform(valor: number | null | undefined): string {
    return formatarMoeda(valor);
  }
}

/** {{ 90 | duracao }} -> 1h 30min */
@Pipe({ name: 'duracao', standalone: false })
export class DuracaoPipe implements PipeTransform {
  transform(minutos: number | null | undefined): string {
    return formatarDuracao(minutos);
  }
}
