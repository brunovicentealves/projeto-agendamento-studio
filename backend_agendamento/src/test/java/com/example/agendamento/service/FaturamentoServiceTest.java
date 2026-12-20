package com.example.agendamento.service;

import com.example.agendamento.dto.FaturamentoDiario;
import com.example.agendamento.dto.FaturamentoMensalResponse;
import com.example.agendamento.model.Agendamento;
import com.example.agendamento.model.StatusAgendamento;
import com.example.agendamento.repository.AgendamentoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FaturamentoServiceTest {

    private static final ZoneId SAO_PAULO = ZoneId.of("America/Sao_Paulo");
    /** "Agora" fixo: 10/12/2026 às 12:00 em São Paulo. */
    private static final Clock RELOGIO = Clock.fixed(
            LocalDateTime.of(2026, 12, 10, 12, 0).atZone(SAO_PAULO).toInstant(), SAO_PAULO);
    private static final YearMonth DEZEMBRO = YearMonth.of(2026, 12);
    private static final LocalDate PRIMEIRO = LocalDate.of(2026, 12, 1);
    private static final LocalDate ULTIMO = LocalDate.of(2026, 12, 31);

    @Mock
    private AgendamentoRepository repository;

    private FaturamentoService service;

    @BeforeEach
    void setUp() {
        service = new FaturamentoService(repository, RELOGIO);
    }

    private static Agendamento agendamento(int dia, String fim, StatusAgendamento status, String valor) {
        return Agendamento.builder().data(LocalDate.of(2026, 12, dia)).horarioFim(LocalTime.parse(fim))
                .status(status).valorTotal(valor == null ? null : new BigDecimal(valor)).usuarioLogin("recepcao").build();
    }

    private void doUsuarioNoMes(Agendamento... agendamentos) {
        when(repository.buscarDoUsuarioNoPeriodo(eq("recepcao"), eq(PRIMEIRO), eq(ULTIMO), any(Sort.class)))
                .thenReturn(List.of(agendamentos));
    }

    @Test
    void somaRealizadoEPrevistoSemContarCancelados() {
        doUsuarioNoMes(
                agendamento(3, "10:00", StatusAgendamento.AGENDADO, "80.00"),    // já passou: realizado
                agendamento(3, "11:00", StatusAgendamento.AGENDADO, "50.50"),    // já passou: realizado
                agendamento(4, "11:00", StatusAgendamento.CANCELADO, "200.00"),  // cancelado: não fatura
                agendamento(5, "15:00", StatusAgendamento.CONCLUIDO, "120.00"),  // concluído: realizado
                agendamento(10, "14:00", StatusAgendamento.AGENDADO, "60.00"),   // hoje, ainda não: previsto
                agendamento(20, "09:00", StatusAgendamento.AGENDADO, "90.00"));  // futuro: previsto

        FaturamentoMensalResponse resposta = service.faturamentoDoMes("recepcao", DEZEMBRO);

        assertThat(resposta.mes()).isEqualTo(DEZEMBRO);
        assertThat(resposta.usuarioLogin()).isEqualTo("recepcao");
        assertThat(resposta.totalRealizado()).isEqualByComparingTo("250.50");
        assertThat(resposta.totalPrevisto()).isEqualByComparingTo("150.00");
        assertThat(resposta.atendimentosRealizados()).isEqualTo(3);
        assertThat(resposta.dias()).hasSize(31);
        assertThat(resposta.dias().get(2)).isEqualTo(new FaturamentoDiario(LocalDate.of(2026, 12, 3), new BigDecimal("130.50")));
        assertThat(resposta.dias().get(3).valor()).isEqualByComparingTo("0");
        assertThat(resposta.dias().get(19).valor()).isEqualByComparingTo("0");
    }

    @Test
    void consultaSoOsAgendamentosDoUsuarioNoMes() {
        doUsuarioNoMes();

        FaturamentoMensalResponse resposta = service.faturamentoDoMes("recepcao", DEZEMBRO);

        verify(repository).buscarDoUsuarioNoPeriodo(eq("recepcao"), eq(PRIMEIRO), eq(ULTIMO), any(Sort.class));
        assertThat(resposta.totalRealizado()).isEqualByComparingTo("0");
        assertThat(resposta.totalPrevisto()).isEqualByComparingTo("0");
        assertThat(resposta.atendimentosRealizados()).isZero();
    }

    @Test
    void agendamentoSemValorContaComoZero() {
        doUsuarioNoMes(agendamento(2, "10:00", StatusAgendamento.AGENDADO, null));

        assertThat(service.faturamentoDoMes("recepcao", DEZEMBRO).totalRealizado()).isEqualByComparingTo("0");
    }
}
