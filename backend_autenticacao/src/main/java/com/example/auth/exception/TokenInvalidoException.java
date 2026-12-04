package com.example.auth.exception;

/** Token ausente, mal formado, expirado ou de usuário que não existe mais. */
public class TokenInvalidoException extends RuntimeException {

    public TokenInvalidoException(String mensagem) {
        super(mensagem);
    }
}
