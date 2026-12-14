package com.example.agendamento.exception;

/** Período de consulta mal informado (início depois do fim ou intervalo grande demais): vira 400. */
public class PeriodoInvalidoException extends RuntimeException {

    public PeriodoInvalidoException(String message) {
        super(message);
    }
}
