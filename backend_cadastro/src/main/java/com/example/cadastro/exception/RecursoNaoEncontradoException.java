package com.example.cadastro.exception;

/** Registro procurado pelo id não existe (responde 404). */
public class RecursoNaoEncontradoException extends RuntimeException {

    public RecursoNaoEncontradoException(String mensagem) {
        super(mensagem);
    }
}
