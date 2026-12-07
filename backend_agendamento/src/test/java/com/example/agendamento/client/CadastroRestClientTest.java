package com.example.agendamento.client;

import com.example.agendamento.config.AgendamentoConfig;
import com.example.agendamento.exception.ServicoIndisponivelException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

/** Testa as chamadas HTTP ao backend_cadastro sem rede, com um servidor simulado. */
class CadastroRestClientTest {

    private static final String CADASTRO = "http://cadastro.teste";

    private MockRestServiceServer servidor;
    private CadastroRestClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        servidor = MockRestServiceServer.bindTo(builder).build();
        // usa a mesma configuração da aplicação (url base + repasse do token)
        client = new CadastroRestClient(new AgendamentoConfig().cadastroHttpClient(builder, CADASTRO));

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("recepcao", "token-do-usuario", List.of()));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void buscaClienteRepassandoOTokenEIgnorandoCamposExtras() {
        servidor.expect(requestTo(CADASTRO + "/api/pessoas/c1"))
                .andExpect(method(HttpMethod.GET))
                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer token-do-usuario"))
                .andRespond(withSuccess("""
                        {"id": "c1", "nome": "Maria Silva", "cpf": "123.456.789-00", "endereco": {"cidade": "Canoas"}}
                        """, MediaType.APPLICATION_JSON));

        assertThat(client.buscarCliente("c1")).contains(new ClienteResumo("c1", "Maria Silva"));
        servidor.verify();
    }

    @Test
    void buscaProcedimento() {
        servidor.expect(requestTo(CADASTRO + "/api/procedimentos/p1"))
                .andRespond(withSuccess("""
                        {"id": "p1", "nome": "Corte", "valor": 80.00, "duracaoMinutos": 45, "descricao": "Corte feminino"}
                        """, MediaType.APPLICATION_JSON));

        ProcedimentoResumo procedimento = client.buscarProcedimento("p1").orElseThrow();

        assertThat(procedimento.nome()).isEqualTo("Corte");
        assertThat(procedimento.valor()).isEqualByComparingTo(new BigDecimal("80.00"));
        assertThat(procedimento.duracaoMinutos()).isEqualTo(45);
    }

    @Test
    void cadastroResponde404ViraVazio() {
        servidor.expect(requestTo(CADASTRO + "/api/pessoas/nao-existe"))
                .andRespond(withStatus(HttpStatus.NOT_FOUND));

        assertThat(client.buscarCliente("nao-existe")).isEmpty();
    }

    @Test
    void erroNoCadastroViraServicoIndisponivel() {
        servidor.expect(requestTo(CADASTRO + "/api/procedimentos/p1"))
                .andRespond(withServerError());

        assertThatThrownBy(() -> client.buscarProcedimento("p1"))
                .isInstanceOf(ServicoIndisponivelException.class);
    }
}
