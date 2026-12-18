package com.example.agendamento.model;

import com.example.agendamento.exception.RegraNegocioException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.time.LocalDate;
import java.time.LocalDateTime;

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
}
