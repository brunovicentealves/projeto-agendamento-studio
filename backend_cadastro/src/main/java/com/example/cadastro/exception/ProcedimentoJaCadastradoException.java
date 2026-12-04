package com.example.cadastro.exception;

/** Lançada quando já existe um procedimento com o mesmo nome. */
public class ProcedimentoJaCadastradoException extends ConflitoException {

    public ProcedimentoJaCadastradoException(String nome) {
        super("Já existe um procedimento cadastrado com o nome " + nome);
    }
}
