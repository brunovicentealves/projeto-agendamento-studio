/** Números de um dia do mês (GET /api/agendamentos/estatisticas/mensal). */
export interface EstatisticaDiaria {
  /** AAAA-MM-DD */
  data: string;
  cancelamentos: number;
  procedimentosRealizados: number;
}

/** Resumo do mês para o dashboard, de todo o salão, pela data do agendamento. */
export interface EstatisticaMensal {
  /** AAAA-MM */
  mes: string;
  /** Agendamentos cancelados no mês. */
  totalCancelamentos: number;
  /** Procedimentos de agendamentos concluídos ou que já terminaram (não cancelados). */
  totalProcedimentosRealizados: number;
  /** Procedimentos que ainda vão acontecer no mês. */
  totalProcedimentosPrevistos: number;
  /** Um item por dia, do dia 1 ao último. */
  dias: EstatisticaDiaria[];
}
