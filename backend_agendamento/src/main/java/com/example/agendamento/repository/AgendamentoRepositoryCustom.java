package com.example.agendamento.repository;

import java.time.LocalDate;
import java.util.List;

/** Consultas que o Spring Data não deriva pelo nome do método. */
public interface AgendamentoRepositoryCustom {

    /** Datas distintas que têm pelo menos um agendamento (qualquer status). */
    List<LocalDate> buscarDatasComAgendamento();
}
