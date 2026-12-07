package com.example.cadastro.controller;

import com.example.cadastro.dto.PageResponse;
import com.example.cadastro.model.Pessoa;
import com.example.cadastro.service.PessoaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pessoas")
@RequiredArgsConstructor
public class PessoaController {

    private final PessoaService service;

    @GetMapping
    public ResponseEntity<List<Pessoa>> listar() {
        return ResponseEntity.ok(service.listarTodas());
    }

    /** Lista paginada com filtro: GET /api/pessoas/busca?termo=maria&pagina=0&tamanho=10 */
    @GetMapping("/busca")
    public ResponseEntity<PageResponse<Pessoa>> buscar(
            @RequestParam(required = false) String termo,
            @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "10") int tamanho) {
        return ResponseEntity.ok(service.buscar(termo, pagina, tamanho));
    }

    /** Usado pelo backend_agendamento para conferir se o cliente existe. */
    @GetMapping("/{id}")
    public ResponseEntity<Pessoa> buscarPorId(@PathVariable String id) {
        return ResponseEntity.ok(service.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<Pessoa> criar(@Valid @RequestBody Pessoa pessoa) {
        return ResponseEntity.ok(service.criar(pessoa));
    }
}