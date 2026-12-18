package com.example.agendamento.dto;

import com.example.agendamento.model.Agendamento;
import com.example.agendamento.model.ProcedimentoAgendado;
import com.example.agendamento.model.StatusAgendamento;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public record AgendamentoResponse(
        String id,
        String clienteId,
        String clienteNome,
        List<ProcedimentoAgendado> procedimentos,
        LocalDate data,
        @JsonFormat(pattern = "HH:mm") LocalTime horarioInicio,
        @JsonFormat(pattern = "HH:mm") LocalTime horarioFim,
        Integer duracaoTotalMinutos,
        BigDecimal valorTotal,
        String usuarioLogin,
        StatusAgendamento status,
        LocalDateTime dataCriacao,
        LocalDateTime dataCancelamento,
        String canceladoPor) {

    public static AgendamentoResponse from(Agendamento agendamento) {
        return new AgendamentoResponse(
                agendamento.getId(),
                agendamento.getClienteId(),
                agendamento.getClienteNome(),
                agendamento.getProcedimentos(),
                agendamento.getData(),
                agendamento.getHorarioInicio(),
                agendamento.getHorarioFim(),
                agendamento.getDuracaoTotalMinutos(),
                agendamento.getValorTotal(),
                agendamento.getUsuarioLogin(),
                agendamento.getStatus(),
                agendamento.getDataCriacao(),
                agendamento.getDataCancelamento(),
                agendamento.getCanceladoPor());
    }
}
