package com.example.cadastro.controller;

import com.example.cadastro.config.SecurityConfig;
import com.example.cadastro.dto.PageResponse;
import com.example.cadastro.model.Pessoa;
import com.example.cadastro.security.JwtAuthenticationFilter;
import com.example.cadastro.security.JwtService;
import com.example.cadastro.security.JwtTestTokens;
import com.example.cadastro.service.PessoaService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import com.example.cadastro.exception.RecursoNaoEncontradoException;

@WebMvcTest(PessoaController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class})
class PessoaControllerBuscaTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private PessoaService pessoaService;

    @Test
    void deveRetornarPaginaFiltrada() throws Exception {
        Pessoa maria = Pessoa.builder().nome("Maria Silva").cpf("123.456.789-00").build();
        when(pessoaService.buscar("maria", 1, 5))
                .thenReturn(new PageResponse<>(List.of(maria), 1, 5, 6, 2));

        mockMvc.perform(get("/api/pessoas/busca")
                        .param("termo", "maria")
                        .param("pagina", "1")
                        .param("tamanho", "5")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.valid("admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.conteudo[0].nome").value("Maria Silva"))
                .andExpect(jsonPath("$.pagina").value(1))
                .andExpect(jsonPath("$.tamanho").value(5))
                .andExpect(jsonPath("$.totalElementos").value(6))
                .andExpect(jsonPath("$.totalPaginas").value(2));
    }

    @Test
    void buscaSemTokenDeveRetornar401() throws Exception {
        mockMvc.perform(get("/api/pessoas/busca"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void buscarPorIdDeveRetornarCliente() throws Exception {
        when(pessoaService.buscarPorId("abc")).thenReturn(Pessoa.builder().id("abc").nome("Maria Silva").build());

        mockMvc.perform(get("/api/pessoas/abc")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.valid("admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("abc"))
                .andExpect(jsonPath("$.nome").value("Maria Silva"));
    }

    @Test
    void buscarPorIdInexistenteDeveRetornar404() throws Exception {
        when(pessoaService.buscarPorId("nao-existe"))
                .thenThrow(new RecursoNaoEncontradoException("Cliente não encontrado: nao-existe"));

        mockMvc.perform(get("/api/pessoas/nao-existe")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.valid("admin")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.mensagem").value("Cliente não encontrado: nao-existe"));
    }
}
