package com.example.auth.email;

/** E-mail pronto para envio, com a versão em texto e a versão em HTML do mesmo conteúdo. */
public record MensagemEmail(String destinatario, String assunto, String texto, String html) {
}
