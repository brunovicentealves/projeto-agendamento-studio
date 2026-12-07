package com.example.cadastro.controller;

import com.example.cadastro.dto.ProcedimentoRequest;
import com.example.cadastro.dto.ProcedimentoResponse;
import com.example.cadastro.service.ProcedimentoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/procedimentos")
@RequiredArgsConstructor
@Tag(name = "Procedimentos", description = "Procedimentos estéticos oferecidos pelo salão")
public class ProcedimentoController {

    private final ProcedimentoService service;

    @PostMapping
    @Operation(summary = "Cadastrar procedimento", description = "Cadastra nome, valor, tempo (em minutos) e descrição.")
    public ResponseEntity<ProcedimentoResponse> cadastrar(@Valid @RequestBody ProcedimentoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.cadastrar(request));
    }

    @GetMapping
    @Operation(summary = "Listar procedimentos", description = "Lista todos os procedimentos em ordem alfabética.")
    public ResponseEntity<List<ProcedimentoResponse>> listar() {
        return ResponseEntity.ok(service.listar());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Buscar procedimento pelo id", description = "Usado pelo backend_agendamento. Responde 404 se não existir.")
    public ResponseEntity<ProcedimentoResponse> buscarPorId(@PathVariable String id) {
        return ResponseEntity.ok(service.buscarPorId(id));
    }

    @GetMapping("/busca")
    @Operation(summary = "Buscar procedimentos pelo nome", description = "Nome contém o texto, sem diferenciar maiúsculas.")
    public ResponseEntity<List<ProcedimentoResponse>> buscarPorNome(@RequestParam(defaultValue = "") String nome) {
        return ResponseEntity.ok(service.buscarPorNome(nome));
    }
}
