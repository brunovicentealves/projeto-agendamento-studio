package com.example.agendamento.exception;

/** Agendamento procurado pelo id não existe (responde 404). */
public class RecursoNaoEncontradoException extends RuntimeException {

    public RecursoNaoEncontradoException(String mensagem) {
        super(mensagem);
    }
}
