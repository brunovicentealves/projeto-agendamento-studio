package com.example.auth.email;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mail.MailSendException;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class RecuperacaoSenhaEmailListenerTest {

    private final EnviadorEmail enviadorEmail = mock(EnviadorEmail.class);
    private final RecuperacaoSenhaEmailListener listener =
            new RecuperacaoSenhaEmailListener(enviadorEmail, "http://salao.teste/");

    @Test
    void emailTemOLinkOUsuarioEAValidade() {
        listener.enviarLink(evento("maria"));

        MensagemEmail mensagem = mensagemEnviada();
        assertThat(mensagem.destinatario()).isEqualTo("maria@email.com");
        assertThat(mensagem.texto())
                .contains("http://salao.teste/redefinir-senha#token=abc123", "maria", "30 minutos");
        assertThat(mensagem.html())
                .contains("href=\"http://salao.teste/redefinir-senha#token=abc123\"", "<strong>maria</strong>");
    }

    @Test
    void nomeDeUsuarioComHtmlVaiEscapado() {
        listener.enviarLink(evento("<b>x</b>"));

        assertThat(mensagemEnviada().html()).contains("&lt;b&gt;x&lt;/b&gt;").doesNotContain("<b>x</b>");
    }

    @Test
    void falhaNoServidorDeEmailSoVaiParaOLog() {
        doThrow(new MailSendException("fora do ar")).when(enviadorEmail).enviar(any());

        assertThatCode(() -> listener.enviarLink(evento("maria"))).doesNotThrowAnyException();
    }

    private static RecuperacaoSenhaSolicitada evento(String username) {
        return new RecuperacaoSenhaSolicitada(username, "maria@email.com", "abc123", Duration.ofMinutes(30));
    }

    private MensagemEmail mensagemEnviada() {
        ArgumentCaptor<MensagemEmail> captor = ArgumentCaptor.forClass(MensagemEmail.class);
        verify(enviadorEmail).enviar(captor.capture());
        return captor.getValue();
    }
}
