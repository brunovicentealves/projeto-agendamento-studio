/** Máscaras de digitação: formatam o valor enquanto o usuário digita. */
export type TipoMascara = 'cpf' | 'telefone' | 'cep' | 'uf';

const somenteDigitos = (valor: string, limite: number): string =>
  valor.replace(/\D/g, '').slice(0, limite);

/** 86170570091 -> 861.705.700-91 */
export function mascararCpf(valor: string): string {
  const d = somenteDigitos(valor, 11);
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
}

/** 51995535549 -> (51) 99553-5549 | 5133334444 -> (51) 3333-4444 */
export function mascararTelefone(valor: string): string {
  const d = somenteDigitos(valor, 11);
  if (d.length <= 2) {
    return d.length ? `(${d}` : '';
  }
  const ddd = d.slice(0, 2);
  const numero = d.slice(2);
  const corte = d.length === 11 ? 5 : 4;
  return numero.length > corte
    ? `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`
    : `(${ddd}) ${numero}`;
}

/** 92410700 -> 92410-700 */
export function mascararCep(valor: string): string {
  const d = somenteDigitos(valor, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

/** rs -> RS (só letras, no máximo 2) */
export function mascararUf(valor: string): string {
  return valor.replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase();
}

export function aplicarMascara(tipo: TipoMascara, valor: string): string {
  switch (tipo) {
    case 'cpf': return mascararCpf(valor);
    case 'telefone': return mascararTelefone(valor);
    case 'cep': return mascararCep(valor);
    case 'uf': return mascararUf(valor);
  }
}
