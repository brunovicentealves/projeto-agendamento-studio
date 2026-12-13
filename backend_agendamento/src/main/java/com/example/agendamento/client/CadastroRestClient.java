package com.example.agendamento.client;

import com.example.agendamento.exception.ServicoIndisponivelException;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import java.util.Optional;

/**
 * Chamadas HTTP ao backend_cadastro, protegidas pelo Resilience4j (instância "cadastro"):
 * <ul>
 *   <li>{@code @Retry}: falha passageira (timeout, sem conexão, erro 5xx) ganha uma nova tentativa;</li>
 *   <li>{@code @CircuitBreaker}: com muitas falhas seguidas, para de chamar o cadastro por um tempo
 *       e recusa na hora, em vez de deixar cada agendamento esperando o timeout.</li>
 * </ul>
 * Quando nada disso resolve, o fallback responde {@link ServicoIndisponivelException} (503).
 * Regras em application.properties (resilience4j.*).
 */
@Slf4j
@Component
public class CadastroRestClient implements CadastroClient {

    static final String INSTANCIA = "cadastro";
    private static final String MENSAGEM_INDISPONIVEL =
            "Não foi possível consultar o cadastro de clientes e procedimentos. Tente novamente em instantes.";

    private final RestClient restClient;

    public CadastroRestClient(RestClient cadastroHttpClient) {
        this.restClient = cadastroHttpClient;
    }

    @Override
    @Retry(name = INSTANCIA, fallbackMethod = "clienteIndisponivel")
    @CircuitBreaker(name = INSTANCIA)
    public Optional<ClienteResumo> buscarCliente(String id) {
        return buscar("/api/pessoas/{id}", id, ClienteResumo.class);
    }

    @Override
    @Retry(name = INSTANCIA, fallbackMethod = "procedimentoIndisponivel")
    @CircuitBreaker(name = INSTANCIA)
    public Optional<ProcedimentoResumo> buscarProcedimento(String id) {
        return buscar("/api/procedimentos/{id}", id, ProcedimentoResumo.class);
    }

    /** 404 = não existe (resposta normal). Qualquer outra falha sobe para o Retry/CircuitBreaker. */
    private <T> Optional<T> buscar(String caminho, String id, Class<T> tipo) {
        try {
            return Optional.ofNullable(restClient.get().uri(caminho, id).retrieve().body(tipo));
        } catch (HttpClientErrorException.NotFound ex) {
            return Optional.empty();
        }
    }

    // ---------- fallbacks: chamados quando as tentativas acabam ou o circuito está aberto ----------

    private Optional<ClienteResumo> clienteIndisponivel(String id, Throwable causa) {
        throw indisponivel("cliente", id, causa);
    }

    private Optional<ProcedimentoResumo> procedimentoIndisponivel(String id, Throwable causa) {
        throw indisponivel("procedimento", id, causa);
    }

    private static ServicoIndisponivelException indisponivel(String recurso, String id, Throwable causa) {
        log.warn("backend_cadastro indisponível ao buscar {} {}: {} - {}",
                recurso, id, causa.getClass().getSimpleName(), causa.getMessage());
        return new ServicoIndisponivelException(MENSAGEM_INDISPONIVEL);
    }
}
