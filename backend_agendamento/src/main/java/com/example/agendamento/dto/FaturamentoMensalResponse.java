package com.example.agendamento.dto;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;

/**
 * Faturamento do mês de um usuário (quem fez os agendamentos). O mês sai no JSON como "2026-12".
 *
 * @param usuarioLogin        login do token JWT
 * @param totalRealizado      soma dos valores dos agendamentos já realizados (não cancelados)
 * @param totalPrevisto       soma dos valores dos agendamentos que ainda vão acontecer no mês
 * @param atendimentosRealizados quantidade de agendamentos realizados
 * @param dias                um item por dia do mês, do dia 1 ao último
 */
public record FaturamentoMensalResponse(
        YearMonth mes,
        String usuarioLogin,
        BigDecimal totalRealizado,
        BigDecimal totalPrevisto,
        long atendimentosRealizados,
        List<FaturamentoDiario> dias) {
}
