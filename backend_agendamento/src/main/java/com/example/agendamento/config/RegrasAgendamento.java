package com.example.agendamento.config;

import java.time.LocalTime;

/** Regras do salão configuradas no application.properties (app.agendamento.*). */
public record RegrasAgendamento(LocalTime horarioAbertura, LocalTime horarioFechamento, int maximoProcedimentos) {
}
