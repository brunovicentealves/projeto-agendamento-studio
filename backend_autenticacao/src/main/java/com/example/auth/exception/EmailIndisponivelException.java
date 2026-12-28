package com.example.auth.exception;

/** O serviço subiu sem a conta de e-mail configurada (variáveis MAIL_*). */
public class EmailIndisponivelException extends RuntimeException {

    public EmailIndisponivelException() {
        super("O envio de e-mail ainda não está configurado. Fale com o administrador do sistema.");
    }
}
