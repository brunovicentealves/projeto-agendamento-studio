package com.example.cadastro.exception;

/**
 * Base para erros de "já existe" (registro duplicado).
 * O GlobalExceptionHandler responde 409 para qualquer subclasse,
 * então novos casos não precisam de um handler próprio.
 */
public abstract class ConflitoException extends RuntimeException {

    protected ConflitoException(String mensagem) {
        super(mensagem);
    }
}
