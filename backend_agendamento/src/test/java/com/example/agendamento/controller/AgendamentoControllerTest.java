package com.example.agendamento.controller;

import com.example.agendamento.config.SecurityConfig;
import com.example.agendamento.dto.AgendamentoRequest;
import com.example.agendamento.dto.AgendamentoResponse;
import com.example.agendamento.exception.ConflitoHorarioException;
import com.example.agendamento.exception.PeriodoInvalidoException;
import com.example.agendamento.exception.RecursoNaoEncontradoException;
import com.example.agendamento.exception.RegraNegocioException;
import com.example.agendamento.exception.ServicoIndisponivelException;
import com.example.agendamento.model.ProcedimentoAgendado;
import com.example.agendamento.model.StatusAgendamento;
import com.example.agendamento.security.JwtAuthenticationFilter;
import com.example.agendamento.security.JwtService;
import com.example.agendamento.security.JwtTestTokens;
import com.example.agendamento.service.AgendamentoService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AgendamentoController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class})
class AgendamentoControllerTest {

    private static final String URL = "/api/agendamentos";
    private static final LocalDate DIA = LocalDate.of(2026, 12, 11);

    private static final String PEDIDO_VALIDO = """
            {
              "clienteId": "c1",
              "procedimentoIds": ["p1", "p2"],
              "data": "2026-12-11",
              "horario": "14:00"
            }
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AgendamentoService service;

    private static MockHttpServletRequestBuilder autenticado(MockHttpServletRequestBuilder request) {
        return request.header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.valid("recepcao"));
    }

    private static AgendamentoResponse agendamento() {
        return new AgendamentoResponse("ag1", "c1", "Maria Silva",
                List.of(new ProcedimentoAgendado("p1", "Corte", new BigDecimal("80.00"), 45),
                        new ProcedimentoAgendado("p2", "Escova", new BigDecimal("50.50"), 30)),
                DIA, LocalTime.of(14, 0), LocalTime.of(15, 15), 75, new BigDecimal("130.50"),
                "recepcao", StatusAgendamento.AGENDADO, LocalDateTime.of(2026, 12, 10, 9, 0), null, null);
    }

    // ---------- cadastro ----------

    @Test
    void agendarDeveRetornar201ComLoginDoToken() throws Exception {
        when(service.agendar(any(AgendamentoRequest.class), eq("recepcao"))).thenReturn(agendamento());

        mockMvc.perform(autenticado(post(URL)).contentType(MediaType.APPLICATION_JSON).content(PEDIDO_VALIDO))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("ag1"))
                .andExpect(jsonPath("$.usuarioLogin").value("recepcao"))
                .andExpect(jsonPath("$.data").value("2026-12-11"))
                .andExpect(jsonPath("$.horarioInicio").value("14:00"))
                .andExpect(jsonPath("$.horarioFim").value("15:15"))
                .andExpect(jsonPath("$.duracaoTotalMinutos").value(75))
                .andExpect(jsonPath("$.valorTotal").value(130.50))
                .andExpect(jsonPath("$.procedimentos.length()").value(2));

        verify(service).agendar(eq(new AgendamentoRequest("c1", List.of("p1", "p2"), DIA, LocalTime.of(14, 0))), eq("recepcao"));
    }

    @Test
    void agendarSemTokenDeveRetornar401() throws Exception {
        mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(PEDIDO_VALIDO))
                .andExpect(status().isUnauthorized());
        verify(service, never()).agendar(any(), any());
    }

    @Test
    void agendarSemCamposDeveRetornar400ComMensagens() throws Exception {
        mockMvc.perform(autenticado(post(URL)).contentType(MediaType.APPLICATION_JSON).content("{\"procedimentoIds\": []}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Dados inválidos"))
                .andExpect(jsonPath("$.campos.clienteId").value("Informe o cliente"))
                .andExpect(jsonPath("$.campos.procedimentoIds").value("Informe ao menos um procedimento"))
                .andExpect(jsonPath("$.campos.data").value("Informe a data do agendamento"))
                .andExpect(jsonPath("$.campos.horario").value("Informe o horário do agendamento"));
        verify(service, never()).agendar(any(), any());
    }

    @Test
    void agendarComDataEmFormatoErradoDeveRetornar400() throws Exception {
        mockMvc.perform(autenticado(post(URL)).contentType(MediaType.APPLICATION_JSON)
                        .content(PEDIDO_VALIDO.replace("2026-12-11", "11/12/2026")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void choqueDeHorarioDeveRetornar409() throws Exception {
        when(service.agendar(any(), any())).thenThrow(new ConflitoHorarioException("O cliente já tem um agendamento neste dia das 14:30 às 15:30."));

        mockMvc.perform(autenticado(post(URL)).contentType(MediaType.APPLICATION_JSON).content(PEDIDO_VALIDO))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value("O cliente já tem um agendamento neste dia das 14:30 às 15:30."));
    }

    @Test
    void regraDoSalaoDeveRetornar422() throws Exception {
        when(service.agendar(any(), any())).thenThrow(new RegraNegocioException("Cliente não encontrado: c1"));

        mockMvc.perform(autenticado(post(URL)).contentType(MediaType.APPLICATION_JSON).content(PEDIDO_VALIDO))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.mensagem").value("Cliente não encontrado: c1"));
    }

    @Test
    void cadastroForaDoArDeveRetornar503() throws Exception {
        when(service.agendar(any(), any())).thenThrow(new ServicoIndisponivelException("Cadastro indisponível"));

        mockMvc.perform(autenticado(post(URL)).contentType(MediaType.APPLICATION_JSON).content(PEDIDO_VALIDO))
                .andExpect(status().isServiceUnavailable());
    }

    // ---------- consulta ----------

    @Test
    void buscarPorIdDeveRetornar200() throws Exception {
        when(service.buscarPorId("ag1")).thenReturn(agendamento());

        mockMvc.perform(autenticado(get(URL + "/ag1")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.clienteNome").value("Maria Silva"))
                .andExpect(jsonPath("$.procedimentos[0].nome").value("Corte"));
    }

    @Test
    void buscarPorIdInexistenteDeveRetornar404() throws Exception {
        when(service.buscarPorId("x")).thenThrow(new RecursoNaoEncontradoException("Agendamento não encontrado: x"));

        mockMvc.perform(autenticado(get(URL + "/x")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.mensagem").value("Agendamento não encontrado: x"));
    }

    @Test
    void consultarRepassaOsFiltros() throws Exception {
        when(service.consultar(DIA, "c1")).thenReturn(List.of(agendamento()));

        mockMvc.perform(autenticado(get(URL)).param("data", "2026-12-11").param("clienteId", "c1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value("ag1"));
    }

    @Test
    void consultarSemFiltrosListaTodos() throws Exception {
        when(service.consultar(null, null)).thenReturn(List.of());

        mockMvc.perform(autenticado(get(URL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void consultarComDataInvalidaDeveRetornar400() throws Exception {
        mockMvc.perform(autenticado(get(URL)).param("data", "11/12/2026"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Parâmetro inválido: data. Use data no formato 2026-12-20."));
    }

    // ---------- meus agendamentos ----------

    @Test
    void meusAgendamentosUsaOLoginDoTokenEOPeriodo() throws Exception {
        LocalDate inicio = LocalDate.of(2026, 12, 1);
        LocalDate fim = LocalDate.of(2026, 12, 31);
        when(service.meusAgendamentos("recepcao", inicio, fim)).thenReturn(List.of(agendamento()));

        mockMvc.perform(autenticado(get(URL + "/meus")).param("inicio", "2026-12-01").param("fim", "2026-12-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value("ag1"))
                .andExpect(jsonPath("$[0].clienteNome").value("Maria Silva"))
                .andExpect(jsonPath("$[0].procedimentos[0].nome").value("Corte"))
                .andExpect(jsonPath("$[0].usuarioLogin").value("recepcao"));

        verify(service).meusAgendamentos("recepcao", inicio, fim);
    }

    @Test
    void meusAgendamentosDeOutroUsuarioUsaOLoginDoOutroToken() throws Exception {
        when(service.meusAgendamentos(eq("gerente"), any(), any())).thenReturn(List.of());

        mockMvc.perform(get(URL + "/meus").param("inicio", "2026-12-01").param("fim", "2026-12-31")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.valid("gerente")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        // o login sempre vem do token: não há parâmetro para pedir os agendamentos de outra pessoa
        verify(service).meusAgendamentos(eq("gerente"), any(), any());
        verify(service, never()).meusAgendamentos(eq("recepcao"), any(), any());
    }

    @Test
    void meusAgendamentosComPeriodoInvalidoDeveRetornar400() throws Exception {
        when(service.meusAgendamentos(any(), any(), any()))
                .thenThrow(new PeriodoInvalidoException("A data de início não pode ser depois da data de fim."));

        mockMvc.perform(autenticado(get(URL + "/meus")).param("inicio", "2026-12-31").param("fim", "2026-12-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("A data de início não pode ser depois da data de fim."));
    }

    @Test
    void meusAgendamentosSemFimDeveRetornar400() throws Exception {
        mockMvc.perform(autenticado(get(URL + "/meus")).param("inicio", "2026-12-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Informe o parâmetro: fim."));
        verify(service, never()).meusAgendamentos(any(), any(), any());
    }

    @Test
    void meusAgendamentosComDataEmFormatoErradoDeveRetornar400() throws Exception {
        mockMvc.perform(autenticado(get(URL + "/meus")).param("inicio", "01/12/2026").param("fim", "2026-12-31"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Parâmetro inválido: inicio. Use data no formato 2026-12-20."));
    }

    @Test
    void meusAgendamentosSemTokenDeveRetornar401() throws Exception {
        mockMvc.perform(get(URL + "/meus").param("inicio", "2026-12-01").param("fim", "2026-12-31"))
                .andExpect(status().isUnauthorized());
        verify(service, never()).meusAgendamentos(any(), any(), any());
    }

    @Test
    void consultarSemTokenDeveRetornar401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    // ---------- cancelamento ----------

    @Test
    void cancelarDeveRetornar200ComStatusCanceladoEUsarLoginDoToken() throws Exception {
        AgendamentoResponse a = agendamento();
        AgendamentoResponse cancelado = new AgendamentoResponse(a.id(), a.clienteId(), a.clienteNome(), a.procedimentos(),
                a.data(), a.horarioInicio(), a.horarioFim(), a.duracaoTotalMinutos(), a.valorTotal(), a.usuarioLogin(),
                StatusAgendamento.CANCELADO, a.dataCriacao(), LocalDateTime.of(2026, 12, 10, 10, 0), "recepcao");
        when(service.cancelar("ag1", "recepcao")).thenReturn(cancelado);

        mockMvc.perform(autenticado(patch(URL + "/ag1/cancelar")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELADO"))
                .andExpect(jsonPath("$.canceladoPor").value("recepcao"));

        verify(service).cancelar("ag1", "recepcao");
    }

    @Test
    void cancelarInexistenteDeveRetornar404() throws Exception {
        when(service.cancelar("x", "recepcao")).thenThrow(new RecursoNaoEncontradoException("Agendamento não encontrado: x"));

        mockMvc.perform(autenticado(patch(URL + "/x/cancelar")))
                .andExpect(status().isNotFound());
    }

    @Test
    void cancelarJaCanceladoDeveRetornar422() throws Exception {
        when(service.cancelar("ag1", "recepcao")).thenThrow(new RegraNegocioException(
                "Só é possível cancelar um agendamento com status AGENDADO. Status atual: CANCELADO."));

        mockMvc.perform(autenticado(patch(URL + "/ag1/cancelar")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.mensagem").value(
                        "Só é possível cancelar um agendamento com status AGENDADO. Status atual: CANCELADO."));
    }

    @Test
    void cancelarSemTokenDeveRetornar401() throws Exception {
        mockMvc.perform(patch(URL + "/ag1/cancelar"))
                .andExpect(status().isUnauthorized());
        verify(service, never()).cancelar(any(), any());
    }
}
