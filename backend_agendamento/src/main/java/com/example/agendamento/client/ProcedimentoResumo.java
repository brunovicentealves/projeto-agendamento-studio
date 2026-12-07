package com.example.agendamento.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.math.BigDecimal;

/** Parte do procedimento (GET /api/procedimentos/{id} do backend_cadastro) que o agendamento usa. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record ProcedimentoResumo(String id, String nome, BigDecimal valor, Integer duracaoMinutos) {
}
