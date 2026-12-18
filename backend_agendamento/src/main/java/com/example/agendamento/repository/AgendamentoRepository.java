package com.example.agendamento.repository;

import com.example.agendamento.model.Agendamento;
import com.example.agendamento.model.StatusAgendamento;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface AgendamentoRepository extends MongoRepository<Agendamento, String>, AgendamentoRepositoryCustom {

    /** Agendamentos ativos do cliente no dia, para checar choque de horário. */
    List<Agendamento> findByClienteIdAndDataAndStatus(String clienteId, LocalDate data, StatusAgendamento status);

    List<Agendamento> findByDataOrderByHorarioInicioAsc(LocalDate data);

    List<Agendamento> findByClienteIdOrderByDataAscHorarioInicioAsc(String clienteId);

    List<Agendamento> findByClienteIdAndDataOrderByHorarioInicioAsc(String clienteId, LocalDate data);

    /**
     * Agendamentos feitos pelo usuário entre as duas datas, incluindo as pontas.
     * Consulta explícita porque o "Between" derivado do Spring Data Mongo exclui as pontas.
     */
    @Query("{ 'usuarioLogin': ?0, 'data': { $gte: ?1, $lte: ?2 } }")
    List<Agendamento> buscarDoUsuarioNoPeriodo(String usuarioLogin, LocalDate inicio, LocalDate fim, Sort ordem);

    /**
     * Agendamentos de todos os usuários entre as duas datas (inclusive), com só os campos
     * que as estatísticas usam.
     */
    @Query(value = "{ 'data': { $gte: ?0, $lte: ?1 } }",
            fields = "{ 'data': 1, 'horarioFim': 1, 'status': 1, 'procedimentos': 1 }")
    List<Agendamento> buscarParaEstatisticaNoPeriodo(LocalDate inicio, LocalDate fim);
}
