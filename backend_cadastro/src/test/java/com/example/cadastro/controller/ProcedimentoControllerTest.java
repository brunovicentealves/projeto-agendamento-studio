package com.example.cadastro.controller;

import com.example.cadastro.config.SecurityConfig;
import com.example.cadastro.dto.ProcedimentoRequest;
import com.example.cadastro.dto.ProcedimentoResponse;
import com.example.cadastro.exception.ProcedimentoJaCadastradoException;
import com.example.cadastro.security.JwtAuthenticationFilter;
import com.example.cadastro.security.JwtService;
import com.example.cadastro.security.JwtTestTokens;
import com.example.cadastro.service.ProcedimentoService;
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
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import com.example.cadastro.exception.RecursoNaoEncontradoException;

@WebMvcTest(ProcedimentoController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class})
class ProcedimentoControllerTest {

    private static final String URL = "/api/procedimentos";

    private static final String PROCEDIMENTO_VALIDO = """
            {
              "nome": "Limpeza de pele",
              "valor": 150.00,
              "duracaoMinutos": 60,
              "descricao": "Limpeza profunda com extração"
            }
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProcedimentoService service;

    private static MockHttpServletRequestBuilder autenticado(MockHttpServletRequestBuilder request) {
        return request.header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.valid("admin"));
    }

    private static ProcedimentoResponse limpezaDePele() {
        return new ProcedimentoResponse("1", "Limpeza de pele", new BigDecimal("150.00"), 60,
                "Limpeza profunda com extração", LocalDateTime.of(2026, 12, 4, 19, 0));
    }

    @Test
    void cadastrarDeveRetornar201() throws Exception {
        when(service.cadastrar(any(ProcedimentoRequest.class))).thenReturn(limpezaDePele());

        mockMvc.perform(autenticado(post(URL)).contentType(MediaType.APPLICATION_JSON).content(PROCEDIMENTO_VALIDO))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("1"))
                .andExpect(jsonPath("$.nome").value("Limpeza de pele"))
                .andExpect(jsonPath("$.valor").value(150.00))
                .andExpect(jsonPath("$.duracaoMinutos").value(60));
    }

    @Test
    void cadastrarSemCamposObrigatoriosDeveRetornar400ComMensagens() throws Exception {
        mockMvc.perform(autenticado(post(URL)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\": \"\", \"valor\": 0, \"duracaoMinutos\": 2}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nome").value("Nome do procedimento é obrigatório"))
                .andExpect(jsonPath("$.campos.valor").value("Valor deve ser maior que zero"))
                .andExpect(jsonPath("$.campos.duracaoMinutos").value("Tempo mínimo é de 5 minutos"));
        verify(service, never()).cadastrar(any());
    }

    @Test
    void cadastrarComJsonInvalidoDeveRetornar400() throws Exception {
        mockMvc.perform(autenticado(post(URL)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\": \"Escova\", \"valor\": \"abc\", \"duracaoMinutos\": 40}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void cadastrarNomeRepetidoDeveRetornar409() throws Exception {
        when(service.cadastrar(any(ProcedimentoRequest.class)))
                .thenThrow(new ProcedimentoJaCadastradoException("Limpeza de pele"));

        mockMvc.perform(autenticado(post(URL)).contentType(MediaType.APPLICATION_JSON).content(PROCEDIMENTO_VALIDO))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value("Já existe um procedimento cadastrado com o nome Limpeza de pele"));
    }

    @Test
    void listarDeveRetornarTodos() throws Exception {
        when(service.listar()).thenReturn(List.of(limpezaDePele()));

        mockMvc.perform(autenticado(get(URL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nome").value("Limpeza de pele"));
    }

    @Test
    void buscarPorNomeDeveRepassarOTexto() throws Exception {
        when(service.buscarPorNome("pele")).thenReturn(List.of(limpezaDePele()));

        mockMvc.perform(autenticado(get(URL + "/busca").param("nome", "pele")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nome").value("Limpeza de pele"));
    }

    @Test
    void semTokenDeveRetornar401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
        mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(PROCEDIMENTO_VALIDO))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void buscarPorIdDeveRetornarProcedimento() throws Exception {
        when(service.buscarPorId("1")).thenReturn(limpezaDePele());

        mockMvc.perform(autenticado(get(URL + "/1")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Limpeza de pele"))
                .andExpect(jsonPath("$.duracaoMinutos").value(60));
    }

    @Test
    void buscarPorIdInexistenteDeveRetornar404() throws Exception {
        when(service.buscarPorId("x")).thenThrow(new RecursoNaoEncontradoException("Procedimento não encontrado: x"));

        mockMvc.perform(autenticado(get(URL + "/x")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.mensagem").value("Procedimento não encontrado: x"));
    }
}
