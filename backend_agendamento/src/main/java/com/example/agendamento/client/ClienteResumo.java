package com.example.agendamento.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Parte do cliente (GET /api/pessoas/{id} do backend_cadastro) que o agendamento usa. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record ClienteResumo(String id, String nome) {
}
