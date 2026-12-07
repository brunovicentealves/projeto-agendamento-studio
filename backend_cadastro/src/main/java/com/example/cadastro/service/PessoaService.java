package com.example.cadastro.service;

import com.example.cadastro.dto.PageResponse;
import com.example.cadastro.exception.CpfJaCadastradoException;
import com.example.cadastro.exception.RecursoNaoEncontradoException;
import com.example.cadastro.model.Pessoa;
import com.example.cadastro.repository.PessoaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PessoaService {

    static final int TAMANHO_MAXIMO_PAGINA = 50;

    private final PessoaRepository repository;

    public List<Pessoa> listarTodas() {
        return repository.findAll();
    }

    /**
     * Lista clientes de forma paginada, filtrando pelo termo digitado.
     * Página e tamanho fora dos limites são ajustados (tamanho entre 1 e 50).
     */
    public PageResponse<Pessoa> buscar(String termo, int pagina, int tamanho) {
        int paginaValida = Math.max(pagina, 0);
        int tamanhoValido = Math.min(Math.max(tamanho, 1), TAMANHO_MAXIMO_PAGINA);
        var pageable = PageRequest.of(paginaValida, tamanhoValido, Sort.by("nome").ascending());
        return PageResponse.from(repository.buscar(termo, pageable));
    }

    public Pessoa buscarPorId(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Cliente não encontrado: " + id));
    }

    public Pessoa criar(Pessoa pessoa) {
        if (repository.existsByCpf(pessoa.getCpf())) {
            throw new CpfJaCadastradoException(pessoa.getCpf());
        }
        pessoa.setDataCadastro(LocalDateTime.now());
        pessoa.setDataAtualizacao(LocalDateTime.now());
        return repository.save(pessoa);
    }
}