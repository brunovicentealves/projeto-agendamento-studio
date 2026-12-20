package com.example.cadastro.controller;

import com.example.cadastro.config.SecurityConfig;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PessoaController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class})
class PessoaControllerSecurityTest {

    private static final String URL = "/api/pessoas";

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private PessoaService pessoaService;

    @Test
    void semTokenDeveRetornar401() throws Exception {
        mockMvc.perform(get(URL))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void comTokenInvalidoDeveRetornar401() throws Exception {
        mockMvc.perform(get(URL).header(HttpHeaders.AUTHORIZATION, "Bearer token-invalido"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void comTokenExpiradoDeveRetornar401() throws Exception {
        mockMvc.perform(get(URL).header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.expired("admin")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void comRefreshTokenDeveRetornar401() throws Exception {
        mockMvc.perform(get(URL).header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.refresh("admin")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void comTokenDeOutraChaveDeveRetornar401() throws Exception {
        mockMvc.perform(get(URL).header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.signedWithAnotherKey("admin")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void comTokenValidoDeveRetornar200() throws Exception {
        when(pessoaService.listarTodas()).thenReturn(List.of());

        mockMvc.perform(get(URL).header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.valid("admin")))
                .andExpect(status().isOk());
    }

    @Test
    void preflightDoFrontDevePassarSemToken() throws Exception {
        mockMvc.perform(options(URL)
                        .header(HttpHeaders.ORIGIN, "http://localhost:4200")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:4200"));
    }
}
