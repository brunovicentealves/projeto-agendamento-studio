package com.example.auth.exception;

/** Username ou e-mail já usado por outro usuário. */
public class UsuarioJaCadastradoException extends RuntimeException {

    public UsuarioJaCadastradoException(String mensagem) {
        super(mensagem);
    }
}
