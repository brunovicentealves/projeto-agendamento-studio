package com.example.cadastro.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/** Dados para cadastrar um procedimento estético. */
public record ProcedimentoRequest(

        @NotBlank(message = "Nome do procedimento é obrigatório")
        @Size(max = 100, message = "Nome deve ter no máximo 100 caracteres")
        String nome,

        @NotNull(message = "Valor é obrigatório")
        @DecimalMin(value = "0.01", message = "Valor deve ser maior que zero")
        @Digits(integer = 7, fraction = 2, message = "Valor deve ter no máximo 2 casas decimais")
        BigDecimal valor,

        @NotNull(message = "Tempo do procedimento é obrigatório")
        @Min(value = 5, message = "Tempo mínimo é de 5 minutos")
        @Max(value = 720, message = "Tempo máximo é de 720 minutos (12 horas)")
        Integer duracaoMinutos,

        @Size(max = 500, message = "Descrição deve ter no máximo 500 caracteres")
        String descricao) {
}
