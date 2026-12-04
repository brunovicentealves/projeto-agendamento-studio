package com.example.cadastro.exception;

/** Lançada quando já existe um cliente com o mesmo CPF. */
public class CpfJaCadastradoException extends ConflitoException {

    public CpfJaCadastradoException(String cpf) {
        super("Já existe um cliente cadastrado com o CPF " + cpf);
    }
}
