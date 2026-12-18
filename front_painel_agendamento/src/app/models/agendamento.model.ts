/** Situação do agendamento, como a API devolve. */
export type StatusAgendamento = 'AGENDADO' | 'CANCELADO' | 'CONCLUIDO';

/** Procedimento como ficou gravado no agendamento (nome, valor e tempo do momento em que foi agendado). */
export interface ProcedimentoAgendado {
  id: string;
  nome: string;
  valor: number;
  duracaoMinutos: number;
}

/** Dados para agendar (POST /api/agendamentos). Quem agendou vem do token, não vai no corpo. */
export interface AgendamentoRequest {
  clienteId: string;
  procedimentoIds: string[];
  /** AAAA-MM-DD */
  data: string;
  /** HH:mm */
  horario: string;
}

/** Agendamento como a API devolve. */
export interface Agendamento {
  id: string;
  clienteId: string;
  clienteNome: string;
  procedimentos: ProcedimentoAgendado[];
  /** AAAA-MM-DD */
  data: string;
  /** HH:mm */
  horarioInicio: string;
  /** HH:mm */
  horarioFim: string;
  duracaoTotalMinutos: number;
  valorTotal: number;
  usuarioLogin: string;
  status: StatusAgendamento;
  dataCriacao: string;
  /** Preenchido quando cancelado (o agendamento continua no banco, para o histórico). */
  dataCancelamento?: string | null;
  /** Login de quem cancelou. */
  canceladoPor?: string | null;
}
