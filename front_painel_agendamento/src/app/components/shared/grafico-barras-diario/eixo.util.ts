/** Menor topo do eixo: com 2, a linha do meio cai em 1 (nunca em 0,5). */
const TOPO_MINIMO = 2;

/**
 * Topo do eixo do gráfico: um número "redondo" maior ou igual ao maior valor
 * (2, 4, 10, 20, 40, 100...), sempre par, para a linha do meio cair num inteiro.
 */
export function topoDoEixo(valores: number[]): number {
  const maior = Math.max(0, ...valores);
  if (maior <= TOPO_MINIMO) {
    return TOPO_MINIMO;
  }
  const potencia = 10 ** Math.floor(Math.log10(maior));
  return [1, 2, 4, 10].map(m => m * potencia).find(v => v >= maior)!;
}

const COMPACTO = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });

/** Rótulo curto para o eixo: 400 -> "400", 2000 -> "2 mil", 1500 -> "1,5 mil". */
export function formatarEixo(valor: number): string {
  return COMPACTO.format(valor);
}
