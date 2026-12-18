package com.example.agendamento.model;

import com.example.agendamento.exception.RegraNegocioException;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Document(collection = "agendamentos")
// atende a consulta "meus agendamentos no período" (usuário + data, já na ordem de horário)
@CompoundIndex(name = "usuario_data_horario", def = "{'usuarioLogin': 1, 'data': 1, 'horarioInicio': 1}")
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

    /** Quando foi cancelado (nulo enquanto não for). O registro fica no banco para o histórico. */
    private LocalDateTime dataCancelamento;

    /** Login (usuário do token JWT) de quem cancelou. */
    private String canceladoPor;

    /**
     * Cancela o agendamento sem apagá-lo: muda o status para CANCELADO e registra quem e quando.
     * Só um agendamento ainda AGENDADO pode ser cancelado (concluído ou já cancelado, não),
     * e só até o dia do agendamento, inclusive: depois que a data passou, fica como está.
     */
    public void cancelar(String usuarioLogin, LocalDateTime momento) {
        if (status != StatusAgendamento.AGENDADO) {
            throw new RegraNegocioException(
                    "Só é possível cancelar um agendamento com status AGENDADO. Status atual: " + status + ".");
        }
        if (momento.toLocalDate().isAfter(data)) {
            throw new RegraNegocioException(
                    "Não é possível cancelar um agendamento de data que já passou. Só dá para cancelar até o dia do agendamento.");
        }
        this.status = StatusAgendamento.CANCELADO;
        this.dataCancelamento = momento;
        this.canceladoPor = usuarioLogin;
    }

    public boolean isCancelado() {
        return status == StatusAgendamento.CANCELADO;
    }

    /**
     * Já foi realizado em {@code momento}: concluído, ou ainda AGENDADO (não cancelado)
     * com o horário de término já passado.
     */
    public boolean foiRealizadoAte(LocalDateTime momento) {
        if (status == StatusAgendamento.CONCLUIDO) {
            return true;
        }
        return status == StatusAgendamento.AGENDADO && !LocalDateTime.of(data, horarioFim).isAfter(momento);
    }

    public int quantidadeProcedimentos() {
        return procedimentos == null ? 0 : procedimentos.size();
    }

    /** Valor combinado do atendimento (zero se não houver), para somas de faturamento. */
    public BigDecimal valorOuZero() {
        return valorTotal == null ? BigDecimal.ZERO : valorTotal;
    }
}
