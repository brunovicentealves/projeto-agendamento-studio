package com.example.agendamento.controller;

import com.example.agendamento.dto.AgendamentoRequest;
import com.example.agendamento.dto.AgendamentoResponse;
import com.example.agendamento.service.AgendamentoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/agendamentos")
@RequiredArgsConstructor
@Tag(name = "Agendamentos", description = "Cadastro e consulta de agendamentos")
public class AgendamentoController {

    private final AgendamentoService service;

    @PostMapping
    @Operation(summary = "Agendar",
            description = "Agenda um ou mais procedimentos para um cliente. O login de quem agendou vem do token JWT. "
                    + "Respostas: 201 criado, 400 dados inválidos, 409 choque de horário do cliente, "
                    + "422 regra do salão (passado, fora do horário, cliente/procedimento inexistente).")
    public ResponseEntity<AgendamentoResponse> agendar(@Valid @RequestBody AgendamentoRequest request,
                                                       Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.agendar(request, authentication.getName()));
    }

    @GetMapping("/meus")
    @Operation(summary = "Meus agendamentos no período",
            description = "Agendamentos feitos pelo usuário do token JWT entre inicio e fim (inclusive), "
                    + "em ordem de data e horário. Período de no máximo 62 dias. "
                    + "Respostas: 200, 400 (datas ausentes, formato errado, início depois do fim ou período longo), 401.")
    public ResponseEntity<List<AgendamentoResponse>> meusAgendamentos(
            @Parameter(example = "2026-12-01")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @Parameter(example = "2026-12-31")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim,
            Authentication authentication) {
        return ResponseEntity.ok(service.meusAgendamentos(authentication.getName(), inicio, fim));
    }

    @PatchMapping("/{id}/cancelar")
    @Operation(summary = "Cancelar agendamento",
            description = "Muda o status para CANCELADO sem excluir do banco (fica no histórico) e registra "
                    + "quem cancelou (login do token JWT) e quando. "
                    + "Só é possível cancelar até o dia do agendamento (inclusive). "
                    + "Respostas: 200 cancelado, 401, 404 não encontrado, 422 já cancelado, concluído ou data já passou.")
    public ResponseEntity<AgendamentoResponse> cancelar(@PathVariable String id, Authentication authentication) {
        return ResponseEntity.ok(service.cancelar(id, authentication.getName()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consultar agendamento pelo id")
    public ResponseEntity<AgendamentoResponse> buscarPorId(@PathVariable String id) {
        return ResponseEntity.ok(service.buscarPorId(id));
    }

    @GetMapping
    @Operation(summary = "Consultar agendamentos",
            description = "Filtros opcionais: data (2026-12-20) e clienteId. Sem filtros, lista todos. "
                    + "Ordem: data e horário.")
    public ResponseEntity<List<AgendamentoResponse>> consultar(
            @Parameter(example = "2026-12-20")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data,
            @RequestParam(required = false) String clienteId) {
        return ResponseEntity.ok(service.consultar(data, clienteId));
    }
}
