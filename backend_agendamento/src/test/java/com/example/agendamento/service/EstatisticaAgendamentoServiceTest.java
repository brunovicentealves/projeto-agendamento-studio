package com.example.agendamento.service;

import com.example.agendamento.dto.EstatisticaDiaria;
import com.example.agendamento.dto.EstatisticaMensalResponse;
import com.example.agendamento.model.Agendamento;
import com.example.agendamento.model.ProcedimentoAgendado;
import com.example.agendamento.model.StatusAgendamento;
import com.example.agendamento.repository.AgendamentoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EstatisticaAgendamentoServiceTest {

    private static final ZoneId SAO_PAULO = ZoneId.of("America/Sao_Paulo");
    /** "Agora" fixo: 10/12/2026 às 12:00 em São Paulo. */
    private static final Clock RELOGIO = Clock.fixed(
            LocalDateTime.of(2026, 12, 10, 12, 0).atZone(SAO_PAULO).toInstant(), SAO_PAULO);
    private static final YearMonth DEZEMBRO = YearMonth.of(2026, 12);

    @Mock
    private AgendamentoRepository repository;

    private EstatisticaAgendamentoService service;

    @BeforeEach
    void setUp() {
        service = new EstatisticaAgendamentoService(repository, RELOGIO);
    }

    private static Agendamento agendamento(int dia, String fim, StatusAgendamento status, int procedimentos) {
        List<ProcedimentoAgendado> lista = IntStream.range(0, procedimentos)
                .mapToObj(i -> new ProcedimentoAgendado("p" + i, "Proc " + i, BigDecimal.TEN, 30))
                .toList();
        return Agendamento.builder().data(LocalDate.of(2026, 12, dia)).horarioFim(LocalTime.parse(fim))
                .status(status).procedimentos(lista).build();
    }

    private void noMesDeDezembro(Agendamento... agendamentos) {
        when(repository.buscarParaEstatisticaNoPeriodo(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31)))
                .thenReturn(List.of(agendamentos));
    }

    private static EstatisticaDiaria dia(EstatisticaMensalResponse resposta, int dia) {
        return resposta.dias().get(dia - 1);
    }

    @Test
    void contaCancelamentosEProcedimentosRealizadosDoMes() {
        noMesDeDezembro(
                agendamento(3, "10:00", StatusAgendamento.AGENDADO, 2),    // já passou: 2 realizados
                agendamento(3, "11:00", StatusAgendamento.CANCELADO, 3),   // cancelado: não conta procedimento
                agendamento(5, "15:00", StatusAgendamento.CONCLUIDO, 1),   // concluído: 1 realizado
                agendamento(10, "11:30", StatusAgendamento.AGENDADO, 1),   // hoje, já terminou: 1 realizado
                agendamento(10, "14:00", StatusAgendamento.AGENDADO, 2),   // hoje, ainda não: previsto
                agendamento(20, "09:00", StatusAgendamento.AGENDADO, 4),   // futuro: previsto
                agendamento(20, "10:00", StatusAgendamento.CANCELADO, 1)); // cancelado no futuro

        EstatisticaMensalResponse resposta = service.estatisticaDoMes(DEZEMBRO);

        assertThat(resposta.mes()).isEqualTo(DEZEMBRO);
        assertThat(resposta.totalCancelamentos()).isEqualTo(2);
        assertThat(resposta.totalProcedimentosRealizados()).isEqualTo(4);
        assertThat(resposta.totalProcedimentosPrevistos()).isEqualTo(6);
        assertThat(dia(resposta, 3)).isEqualTo(new EstatisticaDiaria(LocalDate.of(2026, 12, 3), 1, 2));
        assertThat(dia(resposta, 10)).isEqualTo(new EstatisticaDiaria(LocalDate.of(2026, 12, 10), 0, 1));
        assertThat(dia(resposta, 20)).isEqualTo(new EstatisticaDiaria(LocalDate.of(2026, 12, 20), 1, 0));
    }

    @Test
    void devolveTodosOsDiasDoMesMesmoSemAgendamento() {
        when(repository.buscarParaEstatisticaNoPeriodo(LocalDate.of(2027, 2, 1), LocalDate.of(2027, 2, 28)))
                .thenReturn(List.of());

        EstatisticaMensalResponse resposta = service.estatisticaDoMes(YearMonth.of(2027, 2));

        assertThat(resposta.dias()).hasSize(28);
        assertThat(resposta.dias().get(0).data()).isEqualTo(LocalDate.of(2027, 2, 1));
        assertThat(resposta.dias().get(27).data()).isEqualTo(LocalDate.of(2027, 2, 28));
        assertThat(resposta.totalCancelamentos()).isZero();
        assertThat(resposta.totalProcedimentosRealizados()).isZero();
        assertThat(resposta.totalProcedimentosPrevistos()).isZero();
    }

    @Test
    void mesesComAgendamentosSemRepetirEDoMaisRecenteParaOMaisAntigo() {
        when(repository.buscarDatasComAgendamento()).thenReturn(List.of(
                LocalDate.of(2026, 10, 5), LocalDate.of(2026, 12, 1), LocalDate.of(2026, 10, 20),
                LocalDate.of(2025, 12, 31), LocalDate.of(2026, 12, 18)));

        assertThat(service.mesesComAgendamentos()).containsExactly(
                YearMonth.of(2026, 12), YearMonth.of(2026, 10), YearMonth.of(2025, 12));
    }

    @Test
    void mesAtualUsaOFusoDoSalao() {
        Clock viradaDoAno = Clock.fixed(
                LocalDateTime.of(2026, 12, 31, 23, 0).atZone(SAO_PAULO).toInstant(), SAO_PAULO);

        // 23h em São Paulo já é janeiro em UTC: o mês atual continua dezembro
        assertThat(new EstatisticaAgendamentoService(repository, viradaDoAno).mesAtual()).isEqualTo(DEZEMBRO);
    }
}
