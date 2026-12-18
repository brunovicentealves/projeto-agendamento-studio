package com.example.agendamento.service;

import com.example.agendamento.client.CadastroClient;
import com.example.agendamento.client.ClienteResumo;
import com.example.agendamento.client.ProcedimentoResumo;
import com.example.agendamento.config.RegrasAgendamento;
import com.example.agendamento.dto.AgendamentoRequest;
import com.example.agendamento.dto.AgendamentoResponse;
import com.example.agendamento.exception.ConflitoHorarioException;
import com.example.agendamento.exception.PeriodoInvalidoException;
import com.example.agendamento.exception.RecursoNaoEncontradoException;
import com.example.agendamento.exception.RegraNegocioException;
import com.example.agendamento.model.Agendamento;
import com.example.agendamento.model.ProcedimentoAgendado;
import com.example.agendamento.model.StatusAgendamento;
import com.example.agendamento.repository.AgendamentoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Regras de negócio do agendamento:
 * <ul>
 *   <li>o cliente e todos os procedimentos precisam existir no backend_cadastro;</li>
 *   <li>não se agenda no passado;</li>
 *   <li>o atendimento inteiro (soma dos tempos) cabe no horário de funcionamento;</li>
 *   <li>o cliente não pode ter dois agendamentos com horários sobrepostos;</li>
 *   <li>cancelar não apaga: o agendamento fica no banco com status CANCELADO (histórico).</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
public class AgendamentoService {

    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");
    private static final Sort ORDEM_DATA_HORARIO = Sort.by("data", "horarioInicio");
    /** Limite da consulta por período: cobre a visão de um mês do calendário com folga. */
    static final int MAXIMO_DIAS_PERIODO = 62;

    private final AgendamentoRepository repository;
    private final CadastroClient cadastroClient;
    private final RegrasAgendamento regras;
    private final Clock clock;

    public AgendamentoResponse agendar(AgendamentoRequest request, String usuarioLogin) {
        List<String> procedimentoIds = request.procedimentoIds().stream()
                .map(String::trim)
                .distinct()   // o mesmo procedimento duas vezes no mesmo atendimento conta uma vez
                .toList();
        validarQuantidade(procedimentoIds);

        LocalDateTime inicio = LocalDateTime.of(request.data(), request.horario());
        validarNaoEstaNoPassado(inicio);

        ClienteResumo cliente = cadastroClient.buscarCliente(request.clienteId().trim())
                .orElseThrow(() -> new RegraNegocioException("Cliente não encontrado: " + request.clienteId()));
        List<ProcedimentoAgendado> procedimentos = buscarProcedimentos(procedimentoIds);

        int duracaoTotal = procedimentos.stream().mapToInt(ProcedimentoAgendado::duracaoMinutos).sum();
        BigDecimal valorTotal = procedimentos.stream().map(ProcedimentoAgendado::valor).reduce(BigDecimal.ZERO, BigDecimal::add);
        LocalDateTime fim = inicio.plusMinutes(duracaoTotal);

        validarHorarioDeFuncionamento(inicio, fim);
        validarConflitoDoCliente(cliente.id(), inicio, fim);

        Agendamento agendamento = Agendamento.builder()
                .clienteId(cliente.id())
                .clienteNome(cliente.nome())
                .procedimentos(procedimentos)
                .data(request.data())
                .horarioInicio(inicio.toLocalTime())
                .horarioFim(fim.toLocalTime())
                .duracaoTotalMinutos(duracaoTotal)
                .valorTotal(valorTotal)
                .usuarioLogin(usuarioLogin)
                .status(StatusAgendamento.AGENDADO)
                .dataCriacao(LocalDateTime.now(clock))
                .build();

        return AgendamentoResponse.from(repository.save(agendamento));
    }

    public AgendamentoResponse buscarPorId(String id) {
        return AgendamentoResponse.from(buscarAgendamento(id));
    }

    /**
     * Cancela o agendamento mantendo o registro para histórico (não exclui do banco).
     * A regra de quem pode ser cancelado fica no próprio {@link Agendamento#cancelar}.
     */
    public AgendamentoResponse cancelar(String id, String usuarioLogin) {
        Agendamento agendamento = buscarAgendamento(id);
        agendamento.cancelar(usuarioLogin, LocalDateTime.now(clock));
        return AgendamentoResponse.from(repository.save(agendamento));
    }

    /** Consulta por data e/ou cliente (os dois são opcionais), em ordem de data e horário. */
    public List<AgendamentoResponse> consultar(LocalDate data, String clienteId) {
        boolean temCliente = clienteId != null && !clienteId.isBlank();
        List<Agendamento> agendamentos;
        if (data != null && temCliente) {
            agendamentos = repository.findByClienteIdAndDataOrderByHorarioInicioAsc(clienteId.trim(), data);
        } else if (data != null) {
            agendamentos = repository.findByDataOrderByHorarioInicioAsc(data);
        } else if (temCliente) {
            agendamentos = repository.findByClienteIdOrderByDataAscHorarioInicioAsc(clienteId.trim());
        } else {
            agendamentos = repository.findAll(ORDEM_DATA_HORARIO);
        }
        return agendamentos.stream().map(AgendamentoResponse::from).toList();
    }

    /**
     * Agendamentos feitos pelo usuário logado entre {@code inicio} e {@code fim} (inclusive),
     * em ordem de data e horário. Usado pelo calendário do front.
     */
    public List<AgendamentoResponse> meusAgendamentos(String usuarioLogin, LocalDate inicio, LocalDate fim) {
        validarPeriodo(inicio, fim);
        return repository.buscarDoUsuarioNoPeriodo(usuarioLogin, inicio, fim, ORDEM_DATA_HORARIO).stream()
                .map(AgendamentoResponse::from)
                .toList();
    }

    private Agendamento buscarAgendamento(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Agendamento não encontrado: " + id));
    }

    private void validarPeriodo(LocalDate inicio, LocalDate fim) {
        if (inicio.isAfter(fim)) {
            throw new PeriodoInvalidoException("A data de início não pode ser depois da data de fim.");
        }
        if (ChronoUnit.DAYS.between(inicio, fim) + 1 > MAXIMO_DIAS_PERIODO) {
            throw new PeriodoInvalidoException(
                    "O período pode ter no máximo " + MAXIMO_DIAS_PERIODO + " dias.");
        }
    }

    private void validarQuantidade(List<String> procedimentoIds) {
        if (procedimentoIds.size() > regras.maximoProcedimentos()) {
            throw new RegraNegocioException("Um agendamento pode ter no máximo "
                    + regras.maximoProcedimentos() + " procedimentos.");
        }
    }

    private void validarNaoEstaNoPassado(LocalDateTime inicio) {
        if (inicio.isBefore(LocalDateTime.now(clock))) {
            throw new RegraNegocioException("Não é possível agendar em data ou horário que já passou.");
        }
    }

    private List<ProcedimentoAgendado> buscarProcedimentos(List<String> ids) {
        List<ProcedimentoAgendado> encontrados = new ArrayList<>();
        List<String> naoEncontrados = new ArrayList<>();
        for (String id : ids) {
            Optional<ProcedimentoResumo> procedimento = cadastroClient.buscarProcedimento(id);
            procedimento.ifPresentOrElse(
                    p -> encontrados.add(new ProcedimentoAgendado(p.id(), p.nome(), p.valor(), p.duracaoMinutos())),
                    () -> naoEncontrados.add(id));
        }
        if (!naoEncontrados.isEmpty()) {
            throw new RegraNegocioException("Procedimento(s) não encontrado(s): " + String.join(", ", naoEncontrados));
        }
        return encontrados;
    }

    private void validarHorarioDeFuncionamento(LocalDateTime inicio, LocalDateTime fim) {
        LocalTime abertura = regras.horarioAbertura();
        LocalTime fechamento = regras.horarioFechamento();
        boolean comecaAntesDeAbrir = inicio.toLocalTime().isBefore(abertura);
        boolean passaDoDia = !fim.toLocalDate().equals(inicio.toLocalDate());
        boolean terminaDepoisDeFechar = fim.toLocalTime().isAfter(fechamento);

        if (comecaAntesDeAbrir || passaDoDia || terminaDepoisDeFechar) {
            throw new RegraNegocioException(String.format(
                    "Fora do horário de funcionamento (%s às %s). Este atendimento iria das %s às %s.",
                    abertura.format(HORA), fechamento.format(HORA),
                    inicio.toLocalTime().format(HORA), fim.toLocalTime().format(HORA)));
        }
    }

    private void validarConflitoDoCliente(String clienteId, LocalDateTime inicio, LocalDateTime fim) {
        LocalTime novoInicio = inicio.toLocalTime();
        LocalTime novoFim = fim.toLocalTime();
        repository.findByClienteIdAndDataAndStatus(clienteId, inicio.toLocalDate(), StatusAgendamento.AGENDADO).stream()
                // sobrepõe se começa antes do outro terminar e termina depois do outro começar
                .filter(outro -> novoInicio.isBefore(outro.getHorarioFim()) && novoFim.isAfter(outro.getHorarioInicio()))
                .findFirst()
                .ifPresent(outro -> {
                    throw new ConflitoHorarioException(String.format(
                            "O cliente já tem um agendamento neste dia das %s às %s.",
                            outro.getHorarioInicio().format(HORA), outro.getHorarioFim().format(HORA)));
                });
    }
}
