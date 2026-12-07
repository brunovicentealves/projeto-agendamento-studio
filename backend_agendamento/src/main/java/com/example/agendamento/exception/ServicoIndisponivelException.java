package com.example.agendamento.exception;

/** O backend_cadastro não respondeu como esperado (responde 503). */
public class ServicoIndisponivelException extends RuntimeException {

    public ServicoIndisponivelException(String mensagem) {
        super(mensagem);
    }
}
