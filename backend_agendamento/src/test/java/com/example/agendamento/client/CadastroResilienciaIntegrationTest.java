package com.example.agendamento.client;

import com.example.agendamento.exception.ServicoIndisponivelException;
import com.sun.net.httpserver.HttpServer;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.io.IOException;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Sobe a aplicação com Retry e CircuitBreaker ativos e coloca um servidor HTTP falso
 * no lugar do backend_cadastro, para simular erro, demora e queda.
 * (O MongoDB não é usado aqui; o driver só conecta quando há consulta.)
 */
@SpringBootTest(properties = {
        "app.cadastro.timeout-resposta=500ms",
        "resilience4j.retry.instances.cadastro.wait-duration=10ms",
        "resilience4j.circuitbreaker.instances.cadastro.sliding-window-size=4",
        "resilience4j.circuitbreaker.instances.cadastro.minimum-number-of-calls=4",
        "resilience4j.circuitbreaker.instances.cadastro.wait-duration-in-open-state=60s",
        "resilience4j.circuitbreaker.instances.cadastro.automatic-transition-from-open-to-half-open-enabled=false"
})
class CadastroResilienciaIntegrationTest {

    private static final HttpServer CADASTRO_FALSO;
    private static final AtomicInteger CHAMADAS = new AtomicInteger();
    private static volatile int status;
    private static volatile String corpo;
    private static volatile long atrasoMs;

    static {
        try {
            CADASTRO_FALSO = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        CADASTRO_FALSO.setExecutor(Executors.newCachedThreadPool());
        CADASTRO_FALSO.createContext("/", troca -> {
            CHAMADAS.incrementAndGet();
            dormir(atrasoMs);
            byte[] resposta = corpo == null ? new byte[0] : corpo.getBytes(StandardCharsets.UTF_8);
            troca.getResponseHeaders().add("Content-Type", "application/json");
            troca.sendResponseHeaders(status, resposta.length == 0 ? -1 : resposta.length);
            if (resposta.length > 0) {
                try (OutputStream saida = troca.getResponseBody()) {
                    saida.write(resposta);
                }
            }
            troca.close();
        });
        CADASTRO_FALSO.start();
    }

    @DynamicPropertySource
    static void apontarParaOCadastroFalso(DynamicPropertyRegistry registry) {
        registry.add("app.cadastro.url", () -> "http://localhost:" + CADASTRO_FALSO.getAddress().getPort());
    }

    @AfterAll
    static void desligar() {
        CADASTRO_FALSO.stop(0);
    }

    @Autowired
    private CadastroClient cadastroClient;

    @Autowired
    private CircuitBreakerRegistry circuitBreakers;

    @BeforeEach
    void reiniciar() {
        CHAMADAS.set(0);
        status = 200;
        corpo = null;
        atrasoMs = 0;
        circuitBreakers.circuitBreaker("cadastro").reset();
    }

    @Test
    void respostaNormalFazUmaChamadaSo() {
        corpo = "{\"id\": \"c1\", \"nome\": \"Maria Silva\"}";

        assertThat(cadastroClient.buscarCliente("c1")).contains(new ClienteResumo("c1", "Maria Silva"));
        assertThat(CHAMADAS.get()).isEqualTo(1);
    }

    @Test
    void naoEncontradoNaoGanhaNovaTentativa() {
        status = 404;

        assertThat(cadastroClient.buscarCliente("x")).isEmpty();
        assertThat(CHAMADAS.get()).isEqualTo(1);
    }

    @Test
    void erro500GanhaUmaNovaTentativaEDepoisVira503() {
        status = 500;

        assertThatThrownBy(() -> cadastroClient.buscarProcedimento("p1"))
                .isInstanceOf(ServicoIndisponivelException.class);
        assertThat(CHAMADAS.get()).isEqualTo(2);
    }

    @Test
    void cadastroLentoEstouraOTimeoutEmVezDeTravar() {
        corpo = "{\"id\": \"c1\", \"nome\": \"Maria Silva\"}";
        atrasoMs = 3_000;   // o cadastro levaria 3s; o timeout de resposta do teste é 0,5s
        long inicio = System.nanoTime();

        assertThatThrownBy(() -> cadastroClient.buscarCliente("c1"))
                .isInstanceOf(ServicoIndisponivelException.class);

        long decorridoMs = (System.nanoTime() - inicio) / 1_000_000;
        assertThat(CHAMADAS.get()).isEqualTo(2);            // 2 tentativas de ~0,5s cada
        assertThat(decorridoMs).isLessThan(2_500);           // sem timeout seriam mais de 6s
    }

    @Test
    void comMuitasFalhasOCircuitoAbreERecusaSemChamarOCadastro() {
        status = 500;

        // 2 pedidos x 2 tentativas = 4 falhas: atinge o mínimo e 100% de falha -> circuito abre
        assertThatThrownBy(() -> cadastroClient.buscarCliente("c1")).isInstanceOf(ServicoIndisponivelException.class);
        assertThatThrownBy(() -> cadastroClient.buscarCliente("c1")).isInstanceOf(ServicoIndisponivelException.class);
        assertThat(circuitBreakers.circuitBreaker("cadastro").getState()).isEqualTo(CircuitBreaker.State.OPEN);
        int chamadasAteAbrir = CHAMADAS.get();

        // com o circuito aberto, recusa na hora (503) e o cadastro nem é chamado
        assertThatThrownBy(() -> cadastroClient.buscarProcedimento("p1")).isInstanceOf(ServicoIndisponivelException.class);
        assertThat(CHAMADAS.get()).isEqualTo(chamadasAteAbrir);
    }

    private static void dormir(long ms) {
        if (ms <= 0) {
            return;
        }
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
    }
}
