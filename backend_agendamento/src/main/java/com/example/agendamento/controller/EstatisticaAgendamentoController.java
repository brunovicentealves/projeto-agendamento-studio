package com.example.agendamento.controller;

import com.example.agendamento.dto.EstatisticaMensalResponse;
import com.example.agendamento.dto.FaturamentoMensalResponse;
import com.example.agendamento.service.EstatisticaAgendamentoService;
import com.example.agendamento.service.FaturamentoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/agendamentos/estatisticas")
@RequiredArgsConstructor
@Tag(name = "Estatísticas", description = "Números de agendamentos para o dashboard")
public class EstatisticaAgendamentoController {

    private final EstatisticaAgendamentoService service;
    private final FaturamentoService faturamentoService;

    @GetMapping("/mensal")
    @Operation(summary = "Estatística do mês",
            description = "Total de cancelamentos e de procedimentos realizados no mês (de todo o salão, "
                    + "pela data do agendamento), com o detalhe por dia. Sem o parâmetro mes, usa o mês atual. "
                    + "Respostas: 200, 400 (mes fora do formato 2026-12), 401.")
    public ResponseEntity<EstatisticaMensalResponse> estatisticaDoMes(
            @Parameter(example = "2026-12")
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth mes) {
        return ResponseEntity.ok(service.estatisticaDoMes(mes != null ? mes : service.mesAtual()));
    }

    @GetMapping("/faturamento")
    @Operation(summary = "Meu faturamento no mês",
            description = "Faturamento dos agendamentos feitos pelo usuário do token JWT no mês, pela data do agendamento: "
                    + "realizado (concluído ou já terminado, sem cancelados), previsto (ainda por acontecer) e o realizado "
                    + "por dia. Sem o parâmetro mes, usa o mês atual. Respostas: 200, 400 (mes fora do formato 2026-12), 401.")
    public ResponseEntity<FaturamentoMensalResponse> meuFaturamento(
            @Parameter(example = "2026-12")
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth mes,
            Authentication authentication) {
        YearMonth mesConsultado = mes != null ? mes : service.mesAtual();
        return ResponseEntity.ok(faturamentoService.faturamentoDoMes(authentication.getName(), mesConsultado));
    }

    @GetMapping("/meses")
    @Operation(summary = "Meses com agendamentos",
            description = "Meses (formato 2026-12) que têm pelo menos um agendamento, do mais recente ao mais antigo. "
                    + "Usado no seletor de mês do dashboard.")
    public ResponseEntity<List<YearMonth>> mesesComAgendamentos() {
        return ResponseEntity.ok(service.mesesComAgendamentos());
    }
}
