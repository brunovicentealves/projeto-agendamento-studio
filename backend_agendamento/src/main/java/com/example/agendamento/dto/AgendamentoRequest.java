package com.example.agendamento.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** Dados para agendar. O login de quem agenda vem do token, não do corpo. */
public record AgendamentoRequest(

        @Schema(example = "6752f1c2a9b8e43d1c0a1b2c")
        @NotBlank(message = "Informe o cliente")
        String clienteId,

        @Schema(example = "[\"6752f1c2a9b8e43d1c0a1b2d\", \"6752f1c2a9b8e43d1c0a1b2e\"]")
        @NotEmpty(message = "Informe ao menos um procedimento")
        List<@NotBlank(message = "Id de procedimento não pode ser vazio") String> procedimentoIds,

        @Schema(example = "2026-12-20")
        @NotNull(message = "Informe a data do agendamento")
        LocalDate data,

        @Schema(type = "string", example = "14:30")
        @NotNull(message = "Informe o horário do agendamento")
        LocalTime horario) {
}
