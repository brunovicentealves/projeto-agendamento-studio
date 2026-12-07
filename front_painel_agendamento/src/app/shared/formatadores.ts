const MOEDA = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 150 -> "R$ 150,00" */
export function formatarMoeda(valor: number | null | undefined): string {
  return valor == null || isNaN(valor) ? '' : MOEDA.format(valor);
}

/** 45 -> "45min" | 60 -> "1h" | 90 -> "1h 30min" */
export function formatarDuracao(minutos: number | null | undefined): string {
  if (minutos == null || isNaN(minutos) || minutos <= 0) {
    return '';
  }
  const horas = Math.floor(minutos / 60);
  const resto = Math.round(minutos % 60);
  if (horas === 0) {
    return `${resto}min`;
  }
  return resto === 0 ? `${horas}h` : `${horas}h ${resto}min`;
}
