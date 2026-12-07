package com.example.agendamento.client;

import com.example.agendamento.exception.ServicoIndisponivelException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Optional;

@Slf4j
@Component
public class CadastroRestClient implements CadastroClient {

    private final RestClient restClient;

    public CadastroRestClient(RestClient cadastroHttpClient) {
        this.restClient = cadastroHttpClient;
    }

    @Override
    public Optional<ClienteResumo> buscarCliente(String id) {
        return buscar("/api/pessoas/{id}", id, ClienteResumo.class);
    }

    @Override
    public Optional<ProcedimentoResumo> buscarProcedimento(String id) {
        return buscar("/api/procedimentos/{id}", id, ProcedimentoResumo.class);
    }

    private <T> Optional<T> buscar(String caminho, String id, Class<T> tipo) {
        try {
            return Optional.ofNullable(restClient.get().uri(caminho, id).retrieve().body(tipo));
        } catch (HttpClientErrorException.NotFound ex) {
            return Optional.empty();
        } catch (RestClientException ex) {
            log.error("Falha ao consultar o backend_cadastro em {} (id {})", caminho, id, ex);
            throw new ServicoIndisponivelException(
                    "Não foi possível consultar o cadastro de clientes e procedimentos. Tente novamente.");
        }
    }
}
