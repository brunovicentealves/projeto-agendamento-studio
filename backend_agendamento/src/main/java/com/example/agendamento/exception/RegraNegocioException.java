package com.example.agendamento.exception;

/** Pedido bem formado, mas que fere uma regra do salão (responde 422). */
public class RegraNegocioException extends RuntimeException {

    public RegraNegocioException(String mensagem) {
        super(mensagem);
    }
}
