package com.example.agendamento.config;

import com.example.agendamento.security.TokenAtual;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalTime;
import java.time.ZoneId;

@Configuration
public class AgendamentoConfig {

    /**
     * Relógio no fuso do salão: o container roda em UTC, e sem isso
     * "agendamento no passado" seria calculado 3 horas adiantado.
     */
    @Bean
    public Clock clock(@Value("${app.agendamento.fuso-horario}") String fusoHorario) {
        return Clock.system(ZoneId.of(fusoHorario));
    }

    @Bean
    public RegrasAgendamento regrasAgendamento(
            @Value("${app.agendamento.horario-abertura}") String abertura,
            @Value("${app.agendamento.horario-fechamento}") String fechamento,
            @Value("${app.agendamento.maximo-procedimentos}") int maximoProcedimentos) {
        return new RegrasAgendamento(LocalTime.parse(abertura), LocalTime.parse(fechamento), maximoProcedimentos);
    }

    /**
     * Cliente HTTP do backend_cadastro com tempo máximo de conexão e de resposta.
     * Sem isso, um cadastro travado prenderia as requisições do agendamento indefinidamente.
     */
    @Bean
    public RestClient cadastroHttpClient(RestClient.Builder builder,
                                         @Value("${app.cadastro.url}") String cadastroUrl,
                                         @Value("${app.cadastro.timeout-conexao}") Duration timeoutConexao,
                                         @Value("${app.cadastro.timeout-resposta}") Duration timeoutResposta) {
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(timeoutConexao)
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(timeoutResposta);

        return configurarCadastro(builder.requestFactory(requestFactory), cadastroUrl).build();
    }

    /** URL base + repasse do token JWT da requisição atual (separado para ser usado nos testes). */
    public static RestClient.Builder configurarCadastro(RestClient.Builder builder, String cadastroUrl) {
        return builder
                .baseUrl(cadastroUrl)
                .requestInterceptor((request, body, execution) -> {
                    TokenAtual.obter().ifPresent(token ->
                            request.getHeaders().set(HttpHeaders.AUTHORIZATION, "Bearer " + token));
                    return execution.execute(request, body);
                });
    }
}
