/** Cálculos do dashboard, sem Angular. Meses sempre como "AAAA-MM". */

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "2026-12" -> "dezembro de 2026" */
export function nomeDoMes(mes: string): string {
  const [ano, numero] = mes.split('-').map(Number);
  return `${MESES[numero - 1]} de ${ano}`;
}

/**
 * Opções do seletor: os meses com agendamentos mais o mês exibido (o atual pode não ter nenhum ainda),
 * sem repetir, do mais recente ao mais antigo.
 */
export function opcoesDeMes(mesesComDados: string[], mesExibido: string | null): string[] {
  const todos = mesExibido ? [...mesesComDados, mesExibido] : mesesComDados;
  return [...new Set(todos)].sort().reverse();
}
