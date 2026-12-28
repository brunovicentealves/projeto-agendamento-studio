package com.example.auth.exception;

/** Link de recuperação de senha desconhecido, vencido ou já usado. */
public class LinkRecuperacaoInvalidoException extends RuntimeException {

    public LinkRecuperacaoInvalidoException() {
        super("Este link venceu ou já foi usado. Peça um novo link.");
    }
}
