package com.example.cadastro.service;

import com.example.cadastro.exception.CpfJaCadastradoException;
import com.example.cadastro.model.Pessoa;
import com.example.cadastro.repository.PessoaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PessoaService {

    private final PessoaRepository repository;

    public List<Pessoa> listarTodas() {
        return repository.findAll();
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