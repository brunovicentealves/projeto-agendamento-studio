package com.example.agendamento.service;

import com.example.agendamento.dto.EstatisticaDiaria;
import com.example.agendamento.dto.EstatisticaMensalResponse;
import com.example.agendamento.model.Agendamento;
import com.example.agendamento.repository.AgendamentoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.ToLongFunction;
import java.util.stream.Collectors;

/**
 * Números do salão para o dashboard (todos os usuários), sempre pela data do agendamento:
 * <ul>
 *   <li>cancelamentos: agendamentos com status CANCELADO;</li>
 *   <li>procedimentos realizados: procedimentos de agendamentos concluídos ou que já terminaram
 *       (não cancelados) no momento da consulta;</li>
 *   <li>procedimentos previstos: os que ainda vão acontecer no mês.</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
public class EstatisticaAgendamentoService {

    private final AgendamentoRepository repository;
    private final Clock clock;

    public YearMonth mesAtual() {
        return YearMonth.now(clock);
    }

    public EstatisticaMensalResponse estatisticaDoMes(YearMonth mes) {
        LocalDateTime agora = LocalDateTime.now(clock);
        Map<LocalDate, List<Agendamento>> porDia = repository
                .buscarParaEstatisticaNoPeriodo(mes.atDay(1), mes.atEndOfMonth()).stream()
                .collect(Collectors.groupingBy(Agendamento::getData));

        List<EstatisticaDiaria> dias = mes.atDay(1).datesUntil(mes.atEndOfMonth().plusDays(1))
                .map(dia -> estatisticaDoDia(dia, porDia.getOrDefault(dia, List.of()), agora))
                .toList();

        long previstos = porDia.values().stream()
                .flatMap(List::stream)
                .filter(agendamento -> !agendamento.isCancelado() && !agendamento.foiRealizadoAte(agora))
                .mapToLong(Agendamento::quantidadeProcedimentos)
                .sum();

        return new EstatisticaMensalResponse(mes,
                somar(dias, EstatisticaDiaria::cancelamentos),
                somar(dias, EstatisticaDiaria::procedimentosRealizados),
                previstos,
                dias);
    }

    /** Meses que têm pelo menos um agendamento, do mais recente para o mais antigo. */
    public List<YearMonth> mesesComAgendamentos() {
        return repository.buscarDatasComAgendamento().stream()
                .map(YearMonth::from)
                .distinct()
                .sorted(Comparator.reverseOrder())
                .toList();
    }

    private static EstatisticaDiaria estatisticaDoDia(LocalDate dia, List<Agendamento> agendamentos, LocalDateTime agora) {
        long cancelamentos = agendamentos.stream().filter(Agendamento::isCancelado).count();
        long realizados = agendamentos.stream()
                .filter(agendamento -> agendamento.foiRealizadoAte(agora))
                .mapToLong(Agendamento::quantidadeProcedimentos)
                .sum();
        return new EstatisticaDiaria(dia, cancelamentos, realizados);
    }

    private static long somar(List<EstatisticaDiaria> dias, ToLongFunction<EstatisticaDiaria> campo) {
        return dias.stream().mapToLong(campo).sum();
    }
}
