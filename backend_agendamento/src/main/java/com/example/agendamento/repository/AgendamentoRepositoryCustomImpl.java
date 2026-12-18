package com.example.agendamento.repository;

import com.example.agendamento.model.Agendamento;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;

import java.time.LocalDate;
import java.util.List;

@RequiredArgsConstructor
class AgendamentoRepositoryCustomImpl implements AgendamentoRepositoryCustom {

    private static final String CAMPO_DATA = "data";

    private final MongoTemplate mongoTemplate;

    /** "distinct" no próprio Mongo: só as datas trafegam, não os agendamentos inteiros. */
    @Override
    public List<LocalDate> buscarDatasComAgendamento() {
        return mongoTemplate.findDistinct(new Query(), CAMPO_DATA, Agendamento.class, LocalDate.class);
    }
}
