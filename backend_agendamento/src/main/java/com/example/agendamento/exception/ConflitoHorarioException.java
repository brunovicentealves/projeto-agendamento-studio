package com.example.agendamento.exception;

/** O cliente já tem outro agendamento no mesmo horário (responde 409). */
public class ConflitoHorarioException extends RuntimeException {

    public ConflitoHorarioException(String mensagem) {
        super(mensagem);
    }
}
