import { Agendamento } from '../../models/agendamento.model';
import { HORARIO_ABERTURA, HORARIO_FECHAMENTO, dataIso, deMinutos, emMinutos } from '../cadastro-agendamento/agendamento.validators';

/**
 * Cálculos do calendário, sem Angular: período visível, navegação e posição dos blocos na grade.
 * A semana começa na segunda-feira. Datas são sempre "AAAA-MM-DD" no fuso local.
 */

export type Visao = 'dia' | 'semana' | 'mes';

export interface Periodo {
  /** primeiro dia visível (AAAA-MM-DD) */
  inicio: string;
  /** último dia visível (AAAA-MM-DD), inclusive */
  fim: string;
  /** todos os dias visíveis, em ordem */
  dias: string[];
}

/** Bloco de um agendamento na grade da semana, em % da altura do dia e da largura da coluna. */
export interface Bloco {
  agendamento: Agendamento;
  topo: number;
  altura: number;
  coluna: number;
  totalColunas: number;
}

const ABERTURA = emMinutos(HORARIO_ABERTURA);
const FECHAMENTO = emMinutos(HORARIO_FECHAMENTO);
const MINUTOS_NO_DIA = FECHAMENTO - ABERTURA;

/** "AAAA-MM-DD" -> Date à meia-noite local (new Date("AAAA-MM-DD") seria UTC e poderia cair no dia anterior). */
export function lerData(iso: string): Date {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

export function somarDias(iso: string, dias: number): string {
  const data = lerData(iso);
  data.setDate(data.getDate() + dias);
  return dataIso(data);
}

/** Segunda-feira da semana do dia. */
export function inicioDaSemana(iso: string): string {
  const diaDaSemana = lerData(iso).getDay(); // 0 = domingo
  const voltar = (diaDaSemana + 6) % 7;      // segunda = 0 ... domingo = 6
  return somarDias(iso, -voltar);
}

function diasEntre(inicio: string, fim: string): string[] {
  const dias: string[] = [];
  for (let dia = inicio; dia <= fim; dia = somarDias(dia, 1)) {
    dias.push(dia);
  }
  return dias;
}

/**
 * Dias que aparecem na tela.
 * Dia e semana: segunda a domingo (na visão de dia, a semana é a faixa de cima). Mês: semanas inteiras que cobrem o mês (35 ou 42 dias, dentro do limite de 62 da API).
 */
export function periodoVisivel(referencia: string, visao: Visao): Periodo {
  if (visao !== 'mes') {
    const inicio = inicioDaSemana(referencia);
    const fim = somarDias(inicio, 6);
    return { inicio, fim, dias: diasEntre(inicio, fim) };
  }
  const data = lerData(referencia);
  const primeiroDoMes = dataIso(new Date(data.getFullYear(), data.getMonth(), 1));
  const ultimoDoMes = dataIso(new Date(data.getFullYear(), data.getMonth() + 1, 0));
  const inicio = inicioDaSemana(primeiroDoMes);
  const fim = somarDias(inicioDaSemana(ultimoDoMes), 6);
  return { inicio, fim, dias: diasEntre(inicio, fim) };
}

/** Anterior (-1) ou próximo (+1): um dia, uma semana ou um mês. No mês, a referência vai para o dia 1 (evita 31/01 -> 03/03). */
export function navegar(referencia: string, visao: Visao, passo: number): string {
  if (visao !== 'mes') {
    return somarDias(referencia, visao === 'dia' ? passo : 7 * passo);
  }
  const data = lerData(referencia);
  return dataIso(new Date(data.getFullYear(), data.getMonth() + passo, 1));
}

/** Mesmo mês da referência (para apagar os dias "de fora" na visão de mês). */
export function mesmoMes(dia: string, referencia: string): boolean {
  return dia.slice(0, 7) === referencia.slice(0, 7);
}

/**
 * Posição dos agendamentos de um dia na grade da semana.
 * Altura e topo em % do horário de funcionamento; os que se sobrepõem ficam lado a lado
 * (cada grupo de agendamentos que se encosta divide a largura em colunas).
 */
export function posicionar(agendamentos: Agendamento[]): Bloco[] {
  const ordenados = [...agendamentos].sort((a, b) =>
    a.horarioInicio.localeCompare(b.horarioInicio) || b.horarioFim.localeCompare(a.horarioFim));

  const blocos: Bloco[] = [];
  let grupo: Bloco[] = [];
  let fimDasColunas: number[] = []; // minuto em que cada coluna do grupo fica livre
  let fimDoGrupo = -1;

  const fecharGrupo = () => {
    grupo.forEach(bloco => bloco.totalColunas = fimDasColunas.length);
    blocos.push(...grupo);
    grupo = [];
    fimDasColunas = [];
  };

  for (const agendamento of ordenados) {
    const inicio = Math.max(emMinutos(agendamento.horarioInicio), ABERTURA);
    const fim = Math.min(Math.max(emMinutos(agendamento.horarioFim), inicio), FECHAMENTO);

    if (grupo.length > 0 && inicio >= fimDoGrupo) {
      fecharGrupo();
    }
    let coluna = fimDasColunas.findIndex(livreEm => livreEm <= inicio);
    if (coluna === -1) {
      coluna = fimDasColunas.length;
      fimDasColunas.push(fim);
    } else {
      fimDasColunas[coluna] = fim;
    }
    fimDoGrupo = Math.max(fimDoGrupo, fim);

    grupo.push({
      agendamento,
      topo: ((inicio - ABERTURA) / MINUTOS_NO_DIA) * 100,
      altura: ((fim - inicio) / MINUTOS_NO_DIA) * 100,
      coluna,
      totalColunas: 1
    });
  }
  fecharGrupo();
  return blocos;
}

/** Agendamentos agrupados por dia ("AAAA-MM-DD"), cada dia em ordem de horário. */
export function porDia(agendamentos: Agendamento[]): Map<string, Agendamento[]> {
  const mapa = new Map<string, Agendamento[]>();
  for (const agendamento of agendamentos) {
    mapa.set(agendamento.data, [...(mapa.get(agendamento.data) ?? []), agendamento]);
  }
  mapa.forEach(lista => lista.sort((a, b) => a.horarioInicio.localeCompare(b.horarioInicio)));
  return mapa;
}

/** Horas cheias exibidas na lateral da semana: 08:00 ... 19:00. */
export function horasDoDia(): string[] {
  const horas: string[] = [];
  for (let minuto = ABERTURA; minuto < FECHAMENTO; minuto += 60) {
    horas.push(`${String(Math.floor(minuto / 60)).padStart(2, '0')}:00`);
  }
  return horas;
}

/** Linha da visão de dia: um agendamento ou um intervalo livre entre eles. */
export interface ItemDoDia {
  /** HH:mm */
  inicio: string;
  /** HH:mm */
  fim: string;
  /** null = horário livre */
  agendamento: Agendamento | null;
}

/** Intervalos menores que isto não aparecem como livres. */
const MINIMO_LIVRE = 15;

/**
 * Agendamentos do dia com os intervalos livres entre eles, dentro do horário de funcionamento.
 * Cancelado aparece na lista, mas não ocupa o horário. Só conta como livre o que vem depois de `livreDesde`.
 */
export function linhaDoDia(agendamentos: Agendamento[], livreDesde: string): ItemDoDia[] {
  const itens: ItemDoDia[] = agendamentos.map(agendamento =>
    ({ inicio: agendamento.horarioInicio, fim: agendamento.horarioFim, agendamento }));

  let livre = Math.max(ABERTURA, emMinutos(livreDesde));
  const fecharLivre = (ate: number) => {
    if (ate - livre >= MINIMO_LIVRE) {
      itens.push({ inicio: deMinutos(livre), fim: deMinutos(ate), agendamento: null });
    }
  };
  agendamentos
    .filter(agendamento => agendamento.status !== 'CANCELADO')
    .sort((a, b) => a.horarioInicio.localeCompare(b.horarioInicio))
    .forEach(({ horarioInicio, horarioFim }) => {
      fecharLivre(emMinutos(horarioInicio));
      livre = Math.max(livre, emMinutos(horarioFim));
    });
  fecharLivre(FECHAMENTO);

  return itens.sort((a, b) => a.inicio.localeCompare(b.inicio));
}

/** Próximo horário de 5 em 5 minutos (o passo do campo de horário): 10:21 -> "10:25". */
export function proximoHorario(agora: Date): string {
  return deMinutos(Math.ceil((agora.getHours() * 60 + agora.getMinutes()) / 5) * 5);
}
