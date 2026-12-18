package com.example.agendamento.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Faturamento realizado em um dia do mês, para o gráfico por dia. */
public record FaturamentoDiario(LocalDate data, BigDecimal valor) {
}
