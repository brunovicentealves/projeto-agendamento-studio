package com.example.agendamento.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Document(collection = "agendamentos")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Agendamento {

    @Id
    private String id;

    @Indexed
    private String clienteId;

    /** Nome do cliente no momento do agendamento, para exibir sem consultar o cadastro. */
    private String clienteNome;

    private List<ProcedimentoAgendado> procedimentos;

    @Indexed
    private LocalDate data;

    private LocalTime horarioInicio;

    /** Início + soma do tempo dos procedimentos. */
    private LocalTime horarioFim;

    private Integer duracaoTotalMinutos;

    private BigDecimal valorTotal;

    /** Login (usuário do token JWT) de quem fez o agendamento. */
    private String usuarioLogin;

    private StatusAgendamento status;

    private LocalDateTime dataCriacao;
}
