package com.example.auth.exception;

import java.time.LocalDateTime;
import java.util.Map;

/** Corpo padrão das respostas de erro (mesmo formato do backend_cadastro). */
public record ErroResponse(int status, String mensagem, Map<String, String> campos, LocalDateTime timestamp) {

    public static ErroResponse of(int status, String mensagem) {
        return new ErroResponse(status, mensagem, Map.of(), LocalDateTime.now());
    }

    public static ErroResponse of(int status, String mensagem, Map<String, String> campos) {
        return new ErroResponse(status, mensagem, campos, LocalDateTime.now());
    }
}
