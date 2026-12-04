package com.example.cadastro.dto;

import com.example.cadastro.model.Procedimento;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Procedimento devolvido pela API. */
public record ProcedimentoResponse(
        String id,
        String nome,
        BigDecimal valor,
        Integer duracaoMinutos,
        String descricao,
        LocalDateTime dataCadastro) {

    public static ProcedimentoResponse from(Procedimento procedimento) {
        return new ProcedimentoResponse(
                procedimento.getId(),
                procedimento.getNome(),
                procedimento.getValor(),
                procedimento.getDuracaoMinutos(),
                procedimento.getDescricao(),
                procedimento.getDataCadastro());
    }
}
