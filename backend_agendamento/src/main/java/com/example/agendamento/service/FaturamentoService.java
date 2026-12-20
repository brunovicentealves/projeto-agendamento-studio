package com.example.agendamento.service;

import com.example.agendamento.dto.FaturamentoDiario;
import com.example.agendamento.dto.FaturamentoMensalResponse;
import com.example.agendamento.model.Agendamento;
import com.example.agendamento.repository.AgendamentoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;
import java.util.stream.Collectors;

/**
 * Faturamento do mês de cada usuário: conta os agendamentos que ele fez (login do token),
 * pela data do agendamento e pelo valor combinado no momento em que foi agendado.
 * <ul>
 *   <li>realizado: agendamento concluído ou que já terminou (não cancelado);</li>
 *   <li>previsto: agendado, ainda por acontecer no mês;</li>
 *   <li>cancelado não fatura.</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
public class FaturamentoService {

    private static final Sort ORDEM_DATA_HORARIO = Sort.by("data", "horarioInicio");

    private final AgendamentoRepository repository;
    private final Clock clock;

    public FaturamentoMensalResponse faturamentoDoMes(String usuarioLogin, YearMonth mes) {
        LocalDateTime agora = LocalDateTime.now(clock);
        Predicate<Agendamento> realizado = agendamento -> agendamento.foiRealizadoAte(agora);
        Predicate<Agendamento> previsto = agendamento -> !agendamento.isCancelado() && !agendamento.foiRealizadoAte(agora);

        List<Agendamento> agendamentos = repository.buscarDoUsuarioNoPeriodo(
                usuarioLogin, mes.atDay(1), mes.atEndOfMonth(), ORDEM_DATA_HORARIO);
        Map<LocalDate, BigDecimal> realizadoPorDia = agendamentos.stream()
                .filter(realizado)
                .collect(Collectors.groupingBy(Agendamento::getData,
                        Collectors.reducing(BigDecimal.ZERO, Agendamento::valorOuZero, BigDecimal::add)));

        List<FaturamentoDiario> dias = mes.atDay(1).datesUntil(mes.atEndOfMonth().plusDays(1))
                .map(dia -> new FaturamentoDiario(dia, realizadoPorDia.getOrDefault(dia, BigDecimal.ZERO)))
                .toList();

        return new FaturamentoMensalResponse(mes, usuarioLogin,
                somar(agendamentos, realizado),
                somar(agendamentos, previsto),
                agendamentos.stream().filter(realizado).count(),
                dias);
    }

    private static BigDecimal somar(List<Agendamento> agendamentos, Predicate<Agendamento> filtro) {
        return agendamentos.stream().filter(filtro).map(Agendamento::valorOuZero).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
