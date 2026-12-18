package com.example.agendamento.repository;

import com.example.agendamento.model.Agendamento;
import com.example.agendamento.model.ProcedimentoAgendado;
import com.example.agendamento.model.StatusAgendamento;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.data.mongo.DataMongoTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.containers.MongoDBContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Consultas das estatísticas contra um MongoDB real (Testcontainers). Sem Docker, o teste é pulado. */
@DataMongoTest
@Testcontainers(disabledWithoutDocker = true)
class AgendamentoRepositoryIntegrationTest {

    @Container
    @ServiceConnection
    static final MongoDBContainer MONGO = new MongoDBContainer("mongo:7.0");

    @Autowired
    private AgendamentoRepository repository;

    @BeforeEach
    void limpar() {
        repository.deleteAll();
    }

    private Agendamento salvar(LocalDate data, StatusAgendamento status) {
        return repository.save(Agendamento.builder()
                .clienteId("c1").clienteNome("Maria Silva").usuarioLogin("recepcao")
                .procedimentos(List.of(new ProcedimentoAgendado("p1", "Corte", new BigDecimal("80.00"), 45)))
                .data(data).horarioInicio(LocalTime.of(9, 0)).horarioFim(LocalTime.of(9, 45))
                .status(status).build());
    }

    @Test
    void buscarParaEstatisticaIncluiAsPontasDoPeriodoEDevolveOsCamposUsados() {
        salvar(LocalDate.of(2026, 11, 30), StatusAgendamento.AGENDADO);
        salvar(LocalDate.of(2026, 12, 1), StatusAgendamento.CANCELADO);
        salvar(LocalDate.of(2026, 12, 31), StatusAgendamento.AGENDADO);
        salvar(LocalDate.of(2027, 1, 1), StatusAgendamento.AGENDADO);

        List<Agendamento> doMes = repository.buscarParaEstatisticaNoPeriodo(
                LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31));

        assertThat(doMes).extracting(Agendamento::getData)
                .containsExactlyInAnyOrder(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31));
        Agendamento cancelado = doMes.stream().filter(Agendamento::isCancelado).findFirst().orElseThrow();
        assertThat(cancelado.getHorarioFim()).isEqualTo(LocalTime.of(9, 45));
        assertThat(cancelado.quantidadeProcedimentos()).isEqualTo(1);
        // campos fora da projeção não são carregados
        assertThat(cancelado.getClienteNome()).isNull();
    }

    @Test
    void buscarDatasComAgendamentoDevolveCadaDataUmaVez() {
        salvar(LocalDate.of(2026, 10, 5), StatusAgendamento.AGENDADO);
        salvar(LocalDate.of(2026, 10, 5), StatusAgendamento.CANCELADO);
        salvar(LocalDate.of(2026, 12, 18), StatusAgendamento.CONCLUIDO);

        assertThat(repository.buscarDatasComAgendamento())
                .containsExactlyInAnyOrder(LocalDate.of(2026, 10, 5), LocalDate.of(2026, 12, 18));
    }
}
