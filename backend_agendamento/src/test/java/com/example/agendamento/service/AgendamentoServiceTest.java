package com.example.agendamento.service;

import com.example.agendamento.client.CadastroClient;
import com.example.agendamento.client.ClienteResumo;
import com.example.agendamento.client.ProcedimentoResumo;
import com.example.agendamento.config.RegrasAgendamento;
import com.example.agendamento.dto.AgendamentoRequest;
import com.example.agendamento.dto.AgendamentoResponse;
import com.example.agendamento.exception.ConflitoHorarioException;
import com.example.agendamento.exception.PeriodoInvalidoException;
import com.example.agendamento.exception.RecursoNaoEncontradoException;
import com.example.agendamento.exception.RegraNegocioException;
import com.example.agendamento.model.Agendamento;
import com.example.agendamento.model.ProcedimentoAgendado;
import com.example.agendamento.model.StatusAgendamento;
import com.example.agendamento.repository.AgendamentoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AgendamentoServiceTest {

    private static final ZoneId SAO_PAULO = ZoneId.of("America/Sao_Paulo");
    /** "Agora" fixo nos testes: 10/12/2026 às 09:00 em São Paulo. */
    private static final Clock RELOGIO = Clock.fixed(
            LocalDateTime.of(2026, 12, 10, 9, 0).atZone(SAO_PAULO).toInstant(), SAO_PAULO);
    private static final LocalDate AMANHA = LocalDate.of(2026, 12, 11);

    @Mock
    private AgendamentoRepository repository;
    @Mock
    private CadastroClient cadastroClient;

    private AgendamentoService service;

    private final ProcedimentoResumo corte = new ProcedimentoResumo("p1", "Corte", new BigDecimal("80.00"), 45);
    private final ProcedimentoResumo escova = new ProcedimentoResumo("p2", "Escova", new BigDecimal("50.50"), 30);

    @BeforeEach
    void setUp() {
        RegrasAgendamento regras = new RegrasAgendamento(LocalTime.of(8, 0), LocalTime.of(20, 0), 10);
        service = new AgendamentoService(repository, cadastroClient, regras, RELOGIO);
    }

    private AgendamentoRequest pedido(LocalDate data, String horario, String... procedimentoIds) {
        return new AgendamentoRequest("c1", List.of(procedimentoIds), data, LocalTime.parse(horario));
    }

    /** lenient: nem todo teste usa os dois procedimentos (o Mockito estrito reclamaria do stub sem uso). */
    private void clienteEProcedimentosExistem() {
        lenient().when(cadastroClient.buscarCliente("c1")).thenReturn(Optional.of(new ClienteResumo("c1", "Maria Silva")));
        lenient().when(cadastroClient.buscarProcedimento("p1")).thenReturn(Optional.of(corte));
        lenient().when(cadastroClient.buscarProcedimento("p2")).thenReturn(Optional.of(escova));
    }

    // ---------- sucesso ----------

    @Test
    void deveAgendarSomandoTempoEValorDosProcedimentos() {
        clienteEProcedimentosExistem();
        when(repository.findByClienteIdAndDataAndStatus("c1", AMANHA, StatusAgendamento.AGENDADO)).thenReturn(List.of());
        when(repository.save(any(Agendamento.class))).thenAnswer(inv -> {
            Agendamento a = inv.getArgument(0);
            a.setId("ag1");
            return a;
        });

        AgendamentoResponse resposta = service.agendar(pedido(AMANHA, "14:00", "p1", "p2"), "admin");

        assertThat(resposta.id()).isEqualTo("ag1");
        assertThat(resposta.clienteNome()).isEqualTo("Maria Silva");
        assertThat(resposta.horarioInicio()).isEqualTo(LocalTime.of(14, 0));
        assertThat(resposta.horarioFim()).isEqualTo(LocalTime.of(15, 15));
        assertThat(resposta.duracaoTotalMinutos()).isEqualTo(75);
        assertThat(resposta.valorTotal()).isEqualByComparingTo("130.50");
        assertThat(resposta.usuarioLogin()).isEqualTo("admin");
        assertThat(resposta.status()).isEqualTo(StatusAgendamento.AGENDADO);
        assertThat(resposta.procedimentos()).extracting(ProcedimentoAgendado::nome).containsExactly("Corte", "Escova");
        assertThat(resposta.dataCriacao()).isEqualTo(LocalDateTime.of(2026, 12, 10, 9, 0));
    }

    @Test
    void procedimentoRepetidoNoPedidoContaUmaVez() {
        clienteEProcedimentosExistem();
        when(repository.findByClienteIdAndDataAndStatus(any(), any(), any())).thenReturn(List.of());
        when(repository.save(any(Agendamento.class))).thenAnswer(inv -> inv.getArgument(0));

        AgendamentoResponse resposta = service.agendar(pedido(AMANHA, "10:00", "p1", "p1", " p2 "), "admin");

        assertThat(resposta.procedimentos()).hasSize(2);
        assertThat(resposta.duracaoTotalMinutos()).isEqualTo(75);
    }

    @Test
    void podeTerminarExatamenteNoFechamento() {
        clienteEProcedimentosExistem();
        when(repository.findByClienteIdAndDataAndStatus(any(), any(), any())).thenReturn(List.of());
        when(repository.save(any(Agendamento.class))).thenAnswer(inv -> inv.getArgument(0));

        // 18:45 + 75min = 20:00
        AgendamentoResponse resposta = service.agendar(pedido(AMANHA, "18:45", "p1", "p2"), "admin");

        assertThat(resposta.horarioFim()).isEqualTo(LocalTime.of(20, 0));
    }

    @Test
    void podeAgendarLogoDepoisDeOutroAgendamentoDoCliente() {
        clienteEProcedimentosExistem();
        when(repository.findByClienteIdAndDataAndStatus("c1", AMANHA, StatusAgendamento.AGENDADO))
                .thenReturn(List.of(existente(LocalTime.of(13, 0), LocalTime.of(14, 0))));
        when(repository.save(any(Agendamento.class))).thenAnswer(inv -> inv.getArgument(0));

        AgendamentoResponse resposta = service.agendar(pedido(AMANHA, "14:00", "p1"), "admin");

        assertThat(resposta.horarioInicio()).isEqualTo(LocalTime.of(14, 0));
    }

    // ---------- regras ----------

    @Test
    void naoPodeAgendarNoPassado() {
        LocalDate hoje = LocalDate.of(2026, 12, 10);

        assertThatThrownBy(() -> service.agendar(pedido(hoje, "08:30", "p1"), "admin"))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Não é possível agendar em data ou horário que já passou.");
        verifyNoInteractions(cadastroClient);
        verify(repository, never()).save(any());
    }

    @Test
    void clienteInexistenteEhRecusado() {
        when(cadastroClient.buscarCliente("c1")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.agendar(pedido(AMANHA, "14:00", "p1"), "admin"))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Cliente não encontrado: c1");
        verify(repository, never()).save(any());
    }

    @Test
    void listaTodosOsProcedimentosInexistentes() {
        when(cadastroClient.buscarCliente("c1")).thenReturn(Optional.of(new ClienteResumo("c1", "Maria Silva")));
        when(cadastroClient.buscarProcedimento("p1")).thenReturn(Optional.of(corte));
        when(cadastroClient.buscarProcedimento("x1")).thenReturn(Optional.empty());
        when(cadastroClient.buscarProcedimento("x2")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.agendar(pedido(AMANHA, "14:00", "p1", "x1", "x2"), "admin"))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Procedimento(s) não encontrado(s): x1, x2");
    }

    @Test
    void naoPodeComecarAntesDeAbrir() {
        clienteEProcedimentosExistem();

        assertThatThrownBy(() -> service.agendar(pedido(AMANHA, "07:30", "p1"), "admin"))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Fora do horário de funcionamento (08:00 às 20:00). Este atendimento iria das 07:30 às 08:15.");
    }

    @Test
    void naoPodeTerminarDepoisDeFechar() {
        clienteEProcedimentosExistem();

        // 19:00 + 75min = 20:15
        assertThatThrownBy(() -> service.agendar(pedido(AMANHA, "19:00", "p1", "p2"), "admin"))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("iria das 19:00 às 20:15");
        verify(repository, never()).save(any());
    }

    @Test
    void limiteDeProcedimentosPorAgendamento() {
        AgendamentoRequest muitos = new AgendamentoRequest("c1",
                List.of("p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10", "p11"), AMANHA, LocalTime.of(10, 0));

        assertThatThrownBy(() -> service.agendar(muitos, "admin"))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Um agendamento pode ter no máximo 10 procedimentos.");
    }

    @Test
    void clienteNaoPodeTerHorariosSobrepostos() {
        clienteEProcedimentosExistem();
        when(repository.findByClienteIdAndDataAndStatus("c1", AMANHA, StatusAgendamento.AGENDADO))
                .thenReturn(List.of(existente(LocalTime.of(14, 30), LocalTime.of(15, 30))));

        assertThatThrownBy(() -> service.agendar(pedido(AMANHA, "14:00", "p1"), "admin"))
                .isInstanceOf(ConflitoHorarioException.class)
                .hasMessage("O cliente já tem um agendamento neste dia das 14:30 às 15:30.");
        verify(repository, never()).save(any());
    }

    // ---------- consultas ----------

    @Test
    void buscarPorIdInexistenteLancaNaoEncontrado() {
        when(repository.findById("x")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.buscarPorId("x"))
                .isInstanceOf(RecursoNaoEncontradoException.class)
                .hasMessage("Agendamento não encontrado: x");
    }

    @Test
    void consultarEscolheOFiltroCerto() {
        when(repository.findByDataOrderByHorarioInicioAsc(AMANHA)).thenReturn(List.of(existente(LocalTime.of(9, 0), LocalTime.of(10, 0))));
        when(repository.findByClienteIdOrderByDataAscHorarioInicioAsc("c1")).thenReturn(List.of());
        when(repository.findByClienteIdAndDataOrderByHorarioInicioAsc("c1", AMANHA)).thenReturn(List.of());
        when(repository.findAll(any(Sort.class))).thenReturn(List.of());

        assertThat(service.consultar(AMANHA, null)).hasSize(1);
        assertThat(service.consultar(null, " c1 ")).isEmpty();
        assertThat(service.consultar(AMANHA, "c1")).isEmpty();
        assertThat(service.consultar(null, "  ")).isEmpty();

        verify(repository).findByDataOrderByHorarioInicioAsc(AMANHA);
        verify(repository).findByClienteIdOrderByDataAscHorarioInicioAsc("c1");
        verify(repository).findByClienteIdAndDataOrderByHorarioInicioAsc("c1", AMANHA);
        ArgumentCaptor<Sort> ordem = ArgumentCaptor.forClass(Sort.class);
        verify(repository).findAll(ordem.capture());
        assertThat(ordem.getValue()).isEqualTo(Sort.by("data", "horarioInicio"));
    }

    // ---------- cancelamento ----------

    @Test
    void cancelarMantemNoBancoComStatusCanceladoEQuemCancelou() {
        when(repository.findById("existente")).thenReturn(Optional.of(existente(LocalTime.of(9, 0), LocalTime.of(10, 0))));
        when(repository.save(any(Agendamento.class))).thenAnswer(inv -> inv.getArgument(0));

        AgendamentoResponse resposta = service.cancelar("existente", "recepcao");

        assertThat(resposta.status()).isEqualTo(StatusAgendamento.CANCELADO);
        assertThat(resposta.canceladoPor()).isEqualTo("recepcao");
        assertThat(resposta.dataCancelamento()).isEqualTo(LocalDateTime.of(2026, 12, 10, 9, 0));
        ArgumentCaptor<Agendamento> salvo = ArgumentCaptor.forClass(Agendamento.class);
        verify(repository).save(salvo.capture());
        assertThat(salvo.getValue().getId()).isEqualTo("existente");
        assertThat(salvo.getValue().getStatus()).isEqualTo(StatusAgendamento.CANCELADO);
        verify(repository, never()).delete(any());
        verify(repository, never()).deleteById(any());
    }

    @Test
    void cancelarInexistenteLancaNaoEncontrado() {
        when(repository.findById("x")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.cancelar("x", "recepcao"))
                .isInstanceOf(RecursoNaoEncontradoException.class)
                .hasMessage("Agendamento não encontrado: x");
        verify(repository, never()).save(any());
    }

    @Test
    void cancelarJaCanceladoLancaRegraNegocioENaoSalva() {
        Agendamento cancelado = existente(LocalTime.of(9, 0), LocalTime.of(10, 0));
        cancelado.setStatus(StatusAgendamento.CANCELADO);
        when(repository.findById("existente")).thenReturn(Optional.of(cancelado));

        assertThatThrownBy(() -> service.cancelar("existente", "recepcao"))
                .isInstanceOf(RegraNegocioException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void cancelarAgendamentoDeDataQueJaPassouLancaRegraNegocioENaoSalva() {
        Agendamento deOntem = existente(LocalTime.of(9, 0), LocalTime.of(10, 0));
        deOntem.setData(LocalDate.of(2026, 12, 9));
        when(repository.findById("existente")).thenReturn(Optional.of(deOntem));

        assertThatThrownBy(() -> service.cancelar("existente", "recepcao"))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("data que já passou");
        verify(repository, never()).save(any());
    }

    // ---------- meus agendamentos no período ----------

    @Test
    void meusAgendamentosBuscaSoDoUsuarioNoPeriodoEmOrdem() {
        LocalDate inicio = LocalDate.of(2026, 12, 1);
        LocalDate fim = LocalDate.of(2026, 12, 31);
        when(repository.buscarDoUsuarioNoPeriodo("recepcao", inicio, fim, Sort.by("data", "horarioInicio")))
                .thenReturn(List.of(existente(LocalTime.of(9, 0), LocalTime.of(10, 0))));

        List<AgendamentoResponse> resposta = service.meusAgendamentos("recepcao", inicio, fim);

        assertThat(resposta).extracting(AgendamentoResponse::id).containsExactly("existente");
        verify(repository).buscarDoUsuarioNoPeriodo("recepcao", inicio, fim, Sort.by("data", "horarioInicio"));
    }

    @Test
    void meusAgendamentosAceitaUmDiaSoEOLimiteExatoDe62Dias() {
        LocalDate inicio = LocalDate.of(2026, 12, 1);
        when(repository.buscarDoUsuarioNoPeriodo(any(), any(), any(), any())).thenReturn(List.of());

        assertThat(service.meusAgendamentos("recepcao", inicio, inicio)).isEmpty();
        assertThat(service.meusAgendamentos("recepcao", inicio, inicio.plusDays(61))).isEmpty();
    }

    @Test
    void meusAgendamentosComInicioDepoisDoFimLancaPeriodoInvalido() {
        assertThatThrownBy(() -> service.meusAgendamentos("recepcao", AMANHA, AMANHA.minusDays(1)))
                .isInstanceOf(PeriodoInvalidoException.class)
                .hasMessage("A data de início não pode ser depois da data de fim.");
        verifyNoInteractions(repository);
    }

    @Test
    void meusAgendamentosComMaisDe62DiasLancaPeriodoInvalido() {
        LocalDate inicio = LocalDate.of(2026, 12, 1);

        assertThatThrownBy(() -> service.meusAgendamentos("recepcao", inicio, inicio.plusDays(62)))
                .isInstanceOf(PeriodoInvalidoException.class)
                .hasMessage("O período pode ter no máximo 62 dias.");
        verifyNoInteractions(repository);
    }

    private static Agendamento existente(LocalTime inicio, LocalTime fim) {
        return Agendamento.builder()
                .id("existente").clienteId("c1").data(AMANHA)
                .horarioInicio(inicio).horarioFim(fim)
                .status(StatusAgendamento.AGENDADO)
                .procedimentos(List.of())
                .build();
    }
}
