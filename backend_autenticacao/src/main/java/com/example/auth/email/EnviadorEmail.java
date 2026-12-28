package com.example.auth.email;

/** Envio de e-mail. Quem usa não sabe se por trás é SMTP ou um serviço externo. */
public interface EnviadorEmail {

    /** false quando a conta de e-mail não foi configurada. */
    boolean isConfigurado();

    void enviar(MensagemEmail mensagem);
}
