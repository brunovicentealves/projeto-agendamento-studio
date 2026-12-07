package com.example.agendamento.model;

import java.math.BigDecimal;

/**
 * Cópia do procedimento no momento do agendamento (nome, valor e tempo).
 * Se o preço mudar depois no cadastro, o agendamento mantém o valor combinado.
 */
public record ProcedimentoAgendado(String id, String nome, BigDecimal valor, Integer duracaoMinutos) {
}
