package com.example.agendamento.dto;

import java.time.LocalDate;

/** Números de um dia do mês, para o gráfico por dia. */
public record EstatisticaDiaria(LocalDate data, long cancelamentos, long procedimentosRealizados) {
}
