package com.example.agendamento.model;

import com.example.agendamento.exception.RegraNegocioException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AgendamentoTest {

    private static final LocalDateTime AGORA = LocalDateTime.of(2026, 12, 10, 9, 0);
    private static final LocalDate HOJE = AGORA.toLocalDate();

    private static Agendamento comStatus(StatusAgendamento status) {
        return agendamento(status, HOJE.plusDays(1));
    }

    private static Agendamento agendamento(StatusAgendamento status, LocalDate data) {
        return Agendamento.builder().id("ag1").status(status).data(data).build();
    }

    @Test
    void cancelarMudaStatusERegistraQuemEQuando() {
        Agendamento agendamento = comStatus(StatusAgendamento.AGENDADO);

        agendamento.cancelar("recepcao", AGORA);

        assertThat(agendamento.getStatus()).isEqualTo(StatusAgendamento.CANCELADO);
        assertThat(agendamento.getCanceladoPor()).isEqualTo("recepcao");
        assertThat(agendamento.getDataCancelamento()).isEqualTo(AGORA);
    }

    @ParameterizedTest
    @EnumSource(value = StatusAgendamento.class, names = {"CANCELADO", "CONCLUIDO"})
    void soAgendamentoAgendadoPodeSerCancelado(StatusAgendamento status) {
        Agendamento agendamento = comStatus(status);

        assertThatThrownBy(() -> agendamento.cancelar("recepcao", AGORA))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Só é possível cancelar um agendamento com status AGENDADO. Status atual: " + status + ".");
        assertThat(agendamento.getStatus()).isEqualTo(status);
        assertThat(agendamento.getDataCancelamento()).isNull();
        assertThat(agendamento.getCanceladoPor()).isNull();
    }

    @Test
    void podeCancelarNoProprioDiaDoAgendamentoMesmoDepoisDoHorario() {
        Agendamento deHoje = agendamento(StatusAgendamento.AGENDADO, HOJE);

        deHoje.cancelar("recepcao", HOJE.atTime(23, 59));

        assertThat(deHoje.getStatus()).isEqualTo(StatusAgendamento.CANCELADO);
    }

    @Test
    void naoPodeCancelarDepoisQueADataPassou() {
        Agendamento deOntem = agendamento(StatusAgendamento.AGENDADO, HOJE.minusDays(1));

        assertThatThrownBy(() -> deOntem.cancelar("recepcao", AGORA))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Não é possível cancelar um agendamento de data que já passou. "
                        + "Só dá para cancelar até o dia do agendamento.");
        assertThat(deOntem.getStatus()).isEqualTo(StatusAgendamento.AGENDADO);
        assertThat(deOntem.getDataCancelamento()).isNull();
    }

    // ---------- realizado (estatísticas) ----------

    private static Agendamento terminandoAs(StatusAgendamento status, LocalDate data, LocalTime fim) {
        return Agendamento.builder().status(status).data(data).horarioFim(fim).build();
    }

    @Test
    void agendadoQueJaTerminouContaComoRealizado() {
        assertThat(terminandoAs(StatusAgendamento.AGENDADO, HOJE.minusDays(1), LocalTime.of(18, 0)).foiRealizadoAte(AGORA)).isTrue();
        assertThat(terminandoAs(StatusAgendamento.AGENDADO, HOJE, LocalTime.of(9, 0)).foiRealizadoAte(AGORA)).isTrue();
    }

    @Test
    void agendadoQueAindaNaoTerminouNaoContaComoRealizado() {
        assertThat(terminandoAs(StatusAgendamento.AGENDADO, HOJE, LocalTime.of(9, 1)).foiRealizadoAte(AGORA)).isFalse();
        assertThat(terminandoAs(StatusAgendamento.AGENDADO, HOJE.plusDays(1), LocalTime.of(8, 30)).foiRealizadoAte(AGORA)).isFalse();
    }

    @Test
    void concluidoSempreContaECanceladoNuncaConta() {
        assertThat(terminandoAs(StatusAgendamento.CONCLUIDO, HOJE.plusDays(1), LocalTime.of(10, 0)).foiRealizadoAte(AGORA)).isTrue();
        assertThat(terminandoAs(StatusAgendamento.CANCELADO, HOJE.minusDays(1), LocalTime.of(10, 0)).foiRealizadoAte(AGORA)).isFalse();
    }

    @Test
    void quantidadeProcedimentosConsideraListaVazia() {
        assertThat(Agendamento.builder().build().quantidadeProcedimentos()).isZero();
        assertThat(Agendamento.builder().procedimentos(List.of(
                new ProcedimentoAgendado("p1", "Corte", BigDecimal.TEN, 30),
                new ProcedimentoAgendado("p2", "Escova", BigDecimal.ONE, 30))).build().quantidadeProcedimentos()).isEqualTo(2);
    }
}
