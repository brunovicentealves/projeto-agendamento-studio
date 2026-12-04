package com.example.cadastro.controller;

import com.example.cadastro.config.SecurityConfig;
import com.example.cadastro.exception.CpfJaCadastradoException;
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
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PessoaController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class})
class PessoaControllerErrosTest {

    private static final String URL = "/api/pessoas";

    private static final String PESSOA_VALIDA = """
            {
              "nome": "Maria Silva",
              "email": "maria@email.com",
              "cpf": "123.456.789-00",
              "telefone": "(71) 99999-0000",
              "dataNascimento": "1990-05-10",
              "endereco": {
                "logradouro": "Rua A",
                "numero": "10",
                "bairro": "Centro",
                "cidade": "Salvador",
                "estado": "BA",
                "cep": "40000-000"
              }
            }
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private PessoaService pessoaService;

    @Test
    void cpfDuplicadoDeveRetornar409ComMensagem() throws Exception {
        when(pessoaService.criar(any())).thenThrow(new CpfJaCadastradoException("123.456.789-00"));

        mockMvc.perform(post(URL)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.valid("admin"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PESSOA_VALIDA))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.mensagem").value("Já existe um cliente cadastrado com o CPF 123.456.789-00"));
    }

    @Test
    void dadosInvalidosDevemRetornar400ComCampos() throws Exception {
        mockMvc.perform(post(URL)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + JwtTestTokens.valid("admin"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PESSOA_VALIDA.replace("123.456.789-00", "123")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.cpf").value("CPF deve estar no formato 000.000.000-00"));
    }
}
