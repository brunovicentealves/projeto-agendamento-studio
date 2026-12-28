package com.example.auth.email;

import com.example.auth.exception.EmailIndisponivelException;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;

/** Envia pela conta SMTP das propriedades spring.mail.* (no Docker, variáveis MAIL_* do .env). */
@Component
public class SmtpEnviadorEmail implements EnviadorEmail {

    private static final String NOME_REMETENTE = "SalãoNaMão";

    private final JavaMailSender mailSender;
    private final String remetente;

    public SmtpEnviadorEmail(JavaMailSender mailSender, @Value("${app.email.remetente:}") String remetente) {
        this.mailSender = mailSender;
        this.remetente = remetente;
    }

    @Override
    public boolean isConfigurado() {
        return !remetente.isBlank();
    }

    @Override
    public void enviar(MensagemEmail mensagem) {
        if (!isConfigurado()) {
            throw new EmailIndisponivelException();
        }
        mailSender.send(montar(mensagem));
    }

    private MimeMessage montar(MensagemEmail mensagem) {
        MimeMessage mime = mailSender.createMimeMessage();
        try {
            MimeMessageHelper helper = new MimeMessageHelper(mime, true, StandardCharsets.UTF_8.name());
            helper.setFrom(remetente, NOME_REMETENTE);
            helper.setTo(mensagem.destinatario());
            helper.setSubject(mensagem.assunto());
            helper.setText(mensagem.texto(), mensagem.html());
            return mime;
        } catch (MessagingException | UnsupportedEncodingException e) {
            throw new MailPreparationException("Não foi possível montar o e-mail", e);
        }
    }
}
