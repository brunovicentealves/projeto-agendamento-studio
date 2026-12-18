package com.example.agendamento.controller;

import com.example.agendamento.config.SecurityConfig;
import com.example.agendamento.dto.EstatisticaDiaria;
import com.example.agendamento.dto.EstatisticaMensalResponse;
import com.example.agendamento.dto.FaturamentoDiario;
import com.example.agendamento.dto.FaturamentoMensalResponse;
import com.example.agendamento.security.JwtAuthenticationFilter;
import com.example.agendamento.security.JwtService;
import com.example.agendamento.security.JwtTestTokens;
import com.example.agendamento.service.EstatisticaAgendamentoService;
import com.example.agendamento.service.FaturamentoService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(EstatisticaAgendamentoController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class})
class EstatisticaAgendamentoControllerTest {

    private static final String URL = "/api/agendamentos/estatisticas";
    private static final YearMonth NOVEMBRO = YearMonth.of(2026, 11);

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private EstatisticaAgendamentoService service;

    @MockBean
    private FaturamentoService faturamentoService;

    private static MockHttpServletRequestBuilder autenticado(MockHttpServletRequestBuilder request) {
        return request.header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.valid("recepcao"));
    }

    private static EstatisticaMensalResponse estatistica(YearMonth mes) {
        return new EstatisticaMensalResponse(mes, 3, 12, 5,
                List.of(new EstatisticaDiaria(mes.atDay(1), 1, 4)));
    }

    @Test
    void mensalComMesInformadoDevolveOsTotaisEOsDias() throws Exception {
        when(service.estatisticaDoMes(NOVEMBRO)).thenReturn(estatistica(NOVEMBRO));

        mockMvc.perform(autenticado(get(URL + "/mensal").param("mes", "2026-11")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mes").value("2026-11"))
                .andExpect(jsonPath("$.totalCancelamentos").value(3))
                .andExpect(jsonPath("$.totalProcedimentosRealizados").value(12))
                .andExpect(jsonPath("$.totalProcedimentosPrevistos").value(5))
                .andExpect(jsonPath("$.dias[0].data").value("2026-11-01"))
                .andExpect(jsonPath("$.dias[0].cancelamentos").value(1))
                .andExpect(jsonPath("$.dias[0].procedimentosRealizados").value(4));
    }

    @Test
    void mensalSemMesUsaOMesAtual() throws Exception {
        YearMonth dezembro = YearMonth.of(2026, 12);
        when(service.mesAtual()).thenReturn(dezembro);
        when(service.estatisticaDoMes(dezembro)).thenReturn(estatistica(dezembro));

        mockMvc.perform(autenticado(get(URL + "/mensal")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mes").value("2026-12"));
    }

    @Test
    void mensalComMesEmFormatoErradoRetorna400() throws Exception {
        mockMvc.perform(autenticado(get(URL + "/mensal").param("mes", "12/2026")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Parâmetro inválido: mes. Use mês no formato 2026-12."));

        verify(service, never()).estatisticaDoMes(any());
    }

    @Test
    void mesesDevolveListaNoFormatoAnoMes() throws Exception {
        when(service.mesesComAgendamentos()).thenReturn(List.of(YearMonth.of(2026, 12), NOVEMBRO));

        mockMvc.perform(autenticado(get(URL + "/meses")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0]").value("2026-12"))
                .andExpect(jsonPath("$[1]").value("2026-11"));
    }

    @Test
    void faturamentoUsaOLoginDoTokenEOMesInformado() throws Exception {
        when(faturamentoService.faturamentoDoMes("recepcao", NOVEMBRO)).thenReturn(new FaturamentoMensalResponse(
                NOVEMBRO, "recepcao", new BigDecimal("250.50"), new BigDecimal("90.00"), 3,
                List.of(new FaturamentoDiario(NOVEMBRO.atDay(1), new BigDecimal("130.50")))));

        mockMvc.perform(autenticado(get(URL + "/faturamento").param("mes", "2026-11")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mes").value("2026-11"))
                .andExpect(jsonPath("$.usuarioLogin").value("recepcao"))
                .andExpect(jsonPath("$.totalRealizado").value(250.50))
                .andExpect(jsonPath("$.totalPrevisto").value(90.00))
                .andExpect(jsonPath("$.atendimentosRealizados").value(3))
                .andExpect(jsonPath("$.dias[0].data").value("2026-11-01"))
                .andExpect(jsonPath("$.dias[0].valor").value(130.50));
    }

    @Test
    void faturamentoSemMesUsaOMesAtual() throws Exception {
        YearMonth dezembro = YearMonth.of(2026, 12);
        when(service.mesAtual()).thenReturn(dezembro);
        when(faturamentoService.faturamentoDoMes("recepcao", dezembro)).thenReturn(new FaturamentoMensalResponse(
                dezembro, "recepcao", BigDecimal.ZERO, BigDecimal.ZERO, 0, List.of()));

        mockMvc.perform(autenticado(get(URL + "/faturamento")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mes").value("2026-12"));
    }

    @Test
    void semTokenRetorna401() throws Exception {
        mockMvc.perform(get(URL + "/mensal")).andExpect(status().isUnauthorized());
        mockMvc.perform(get(URL + "/meses")).andExpect(status().isUnauthorized());
        mockMvc.perform(get(URL + "/faturamento")).andExpect(status().isUnauthorized());
    }
}
