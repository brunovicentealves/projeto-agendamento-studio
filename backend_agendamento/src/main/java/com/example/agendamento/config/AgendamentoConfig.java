package com.example.agendamento.config;

import com.example.agendamento.security.TokenAtual;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.client.RestClient;

import java.time.Clock;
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

    /** Cliente HTTP do backend_cadastro, repassando o token JWT da requisição atual. */
    @Bean
    public RestClient cadastroHttpClient(RestClient.Builder builder, @Value("${app.cadastro.url}") String cadastroUrl) {
        return builder
                .baseUrl(cadastroUrl)
                .requestInterceptor((request, body, execution) -> {
                    TokenAtual.obter().ifPresent(token ->
                            request.getHeaders().set(HttpHeaders.AUTHORIZATION, "Bearer " + token));
                    return execution.execute(request, body);
                })
                .build();
    }
}
