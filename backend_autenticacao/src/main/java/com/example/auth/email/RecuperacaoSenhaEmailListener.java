package com.example.auth.email;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.util.HtmlUtils;

/**
 * Envia o link de recuperação depois que o token foi gravado, em outra thread: a resposta da API
 * não espera o servidor de e-mail e demora o mesmo tempo para e-mail cadastrado ou não.
 */
@Slf4j
@Component
public class RecuperacaoSenhaEmailListener {

    private static final String ASSUNTO = "Recuperação de senha - SalãoNaMão";

    private static final String TEXTO = """
            Olá!

            Recebemos um pedido para trocar a senha da sua conta no SalãoNaMão.
            Seu usuário para entrar é: %1$s

            Para criar uma nova senha, abra este link:
            %2$s

            O link vale por %3$d minutos e só pode ser usado uma vez.
            Se não foi você que pediu, ignore este e-mail: sua senha continua a mesma.
            """;

    private static final String HTML = """
            <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1e293b">
              <h1 style="font-size:24px;color:#6d28d9;margin:0 0 16px">SalãoNaMão</h1>
              <p>Olá!</p>
              <p>Recebemos um pedido para trocar a senha da sua conta.<br>
                 Seu usuário para entrar é: <strong>%1$s</strong></p>
              <p style="margin:28px 0">
                <a href="%2$s" style="background:#6d28d9;color:#ffffff;text-decoration:none;padding:14px 24px;border-radius:12px;font-weight:bold;display:inline-block">Criar nova senha</a>
              </p>
              <p>O link vale por %3$d minutos e só pode ser usado uma vez.</p>
              <p style="font-size:14px;color:#64748b">Se o botão não abrir, copie este endereço no navegador:<br>
                 <span style="word-break:break-all">%2$s</span></p>
              <p style="font-size:14px;color:#64748b">Se não foi você que pediu, ignore este e-mail: sua senha continua a mesma.</p>
            </div>
            """;

    private final EnviadorEmail enviadorEmail;
    private final String urlFront;

    public RecuperacaoSenhaEmailListener(EnviadorEmail enviadorEmail, @Value("${app.front.url}") String urlFront) {
        this.enviadorEmail = enviadorEmail;
        this.urlFront = urlFront.replaceAll("/+$", "");
    }

    @Async
    @TransactionalEventListener
    public void enviarLink(RecuperacaoSenhaSolicitada evento) {
        try {
            enviadorEmail.enviar(montar(evento));
            log.info("Link de recuperação de senha enviado (usuário {})", evento.username());
        } catch (MailException e) {
            log.error("Falha ao enviar o link de recuperação de senha (usuário {}). Confira as variáveis MAIL_*.",
                    evento.username(), e);
        }
    }

    private MensagemEmail montar(RecuperacaoSenhaSolicitada evento) {
        // Depois do #, o token não é enviado ao servidor do front e não fica no log de acesso do nginx
        String link = urlFront + "/redefinir-senha#token=" + evento.token();
        long minutos = evento.validade().toMinutes();
        return new MensagemEmail(evento.email(), ASSUNTO,
                TEXTO.formatted(evento.username(), link, minutos),
                HTML.formatted(HtmlUtils.htmlEscape(evento.username()), link, minutos));
    }
}
