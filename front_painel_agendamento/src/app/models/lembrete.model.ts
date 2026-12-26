import { Agendamento } from './agendamento.model';

/** Lembrete de um cliente em um dia: um só por cliente, mesmo com mais de um horário marcado. */
export interface Lembrete {
  clienteId: string;
  clienteNome: string;
  /** (00) 00000-0000, como está no cadastro; null se o cliente não estiver mais lá. */
  telefone: string | null;
  /** Agendamentos ativos do cliente no dia, em ordem de horário. */
  agendamentos: Agendamento[];
}
