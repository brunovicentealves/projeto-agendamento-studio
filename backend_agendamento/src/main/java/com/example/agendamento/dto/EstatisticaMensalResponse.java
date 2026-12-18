package com.example.agendamento.dto;

import java.time.YearMonth;
import java.util.List;

/**
 * Resumo do mês para o dashboard. O mês sai no JSON como "2026-12".
 *
 * @param totalCancelamentos           agendamentos do mês com status CANCELADO
 * @param totalProcedimentosRealizados procedimentos de agendamentos concluídos ou já terminados (não cancelados)
 * @param totalProcedimentosPrevistos  procedimentos ainda por acontecer no mês (agendados, não cancelados)
 * @param dias                         um item por dia do mês, do dia 1 ao último
 */
public record EstatisticaMensalResponse(
        YearMonth mes,
        long totalCancelamentos,
        long totalProcedimentosRealizados,
        long totalProcedimentosPrevistos,
        List<EstatisticaDiaria> dias) {
}
