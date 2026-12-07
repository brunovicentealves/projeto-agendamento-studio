package com.example.cadastro.service;

import com.example.cadastro.dto.ProcedimentoRequest;
import com.example.cadastro.dto.ProcedimentoResponse;
import com.example.cadastro.exception.ProcedimentoJaCadastradoException;
import com.example.cadastro.exception.RecursoNaoEncontradoException;
import com.example.cadastro.model.Procedimento;
import com.example.cadastro.repository.ProcedimentoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProcedimentoService {

    private final ProcedimentoRepository repository;

    public ProcedimentoResponse cadastrar(ProcedimentoRequest request) {
        String nome = request.nome().trim();
        if (repository.existsByNomeIgnoreCase(nome)) {
            throw new ProcedimentoJaCadastradoException(nome);
        }

        Procedimento procedimento = Procedimento.builder()
                .nome(nome)
                .valor(request.valor())
                .duracaoMinutos(request.duracaoMinutos())
                .descricao(textoOuNulo(request.descricao()))
                .dataCadastro(LocalDateTime.now())
                .build();

        return ProcedimentoResponse.from(repository.save(procedimento));
    }

    public ProcedimentoResponse buscarPorId(String id) {
        return repository.findById(id)
                .map(ProcedimentoResponse::from)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Procedimento não encontrado: " + id));
    }

    /** Todos os procedimentos em ordem alfabética. */
    public List<ProcedimentoResponse> listar() {
        return repository.findAllByOrderByNomeAsc().stream()
                .map(ProcedimentoResponse::from)
                .toList();
    }

    /** Procedimentos cujo nome contém o texto. Texto vazio devolve todos. */
    public List<ProcedimentoResponse> buscarPorNome(String nome) {
        if (nome == null || nome.isBlank()) {
            return listar();
        }
        return repository.findByNomeContainingIgnoreCaseOrderByNomeAsc(nome.trim()).stream()
                .map(ProcedimentoResponse::from)
                .toList();
    }

    private static String textoOuNulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
