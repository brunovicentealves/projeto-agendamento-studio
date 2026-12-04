package com.example.cadastro.repository;

import com.example.cadastro.model.Pessoa;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/** Consultas que o Spring Data não gera sozinho a partir do nome do método. */
public interface PessoaRepositoryCustom {

    /**
     * Busca clientes cujo nome, e-mail, CPF, telefone ou cidade contenham o termo.
     * Termo vazio devolve todos. O resultado vem paginado.
     */
    Page<Pessoa> buscar(String termo, Pageable pageable);
}
