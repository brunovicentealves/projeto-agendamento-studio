package com.example.auth.controller;

import com.example.auth.entity.RecuperacaoSenhaToken;
import com.example.auth.entity.User;
import com.example.auth.repository.RecuperacaoSenhaTokenRepository;
import com.example.auth.repository.UserRepository;
import com.example.auth.security.TokenOpaco;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Duration;
import java.time.Instant;
import java.util.Properties;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Fluxo completo de recuperação de senha, com o servidor de e-mail simulado. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RecuperacaoSenhaIntegrationTest {

    private static final String RECUPERAR = "/api/auth/senha/recuperar";
    private static final String REDEFINIR = "/api/auth/senha/redefinir";
    private static final Pattern LINK = Pattern.compile("http://front\\.teste/redefinir-senha#token=([\\w-]{43})");

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private RecuperacaoSenhaTokenRepository tokenRepository;
    @MockBean
    private JavaMailSender mailSender;

    private final String senhaAtual = UUID.randomUUID().toString();
    private final String senhaNova = UUID.randomUUID().toString();
    private String username;
    private String email;

    @BeforeEach
    void criarUsuario() throws Exception {
        when(mailSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        username = "rec_" + UUID.randomUUID().toString().substring(0, 8);
        email = username + "@email.com";
        enviar("/api/auth/register",
                "{\"username\":\"%s\",\"email\":\"%s\",\"password\":\"%s\"}".formatted(username, email, senhaAtual))
                .andExpect(status().isOk());
    }

    @Test
    void linkDoEmailTrocaASenhaUmaUnicaVezEEncerraAsSessoes() throws Exception {
        Cookie sessaoAberta = login(senhaAtual).andExpect(status().isOk())
                .andReturn().getResponse().getCookie("refresh_token");

        pedirLink(email.toUpperCase()).andExpect(status().isAccepted());
        String token = tokenDoEmail();
        redefinir(token, senhaNova).andExpect(status().isNoContent());

        login(senhaAtual).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/auth/refresh").cookie(sessaoAberta)).andExpect(status().isUnauthorized());
        login(senhaNova).andExpect(status().isOk());
        redefinir(token, "outra12345").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Este link venceu ou já foi usado. Peça um novo link."));
    }

    @Test
    void emailDesconhecidoRecebeAMesmaRespostaENadaEhEnviado() throws Exception {
        String conhecido = pedirLink(email).andExpect(status().isAccepted()).andReturn().getResponse().getContentAsString();
        tokenDoEmail();
        String desconhecido = pedirLink("ninguem@email.com").andExpect(status().isAccepted())
                .andReturn().getResponse().getContentAsString();

        assertThat(desconhecido).isEqualTo(conhecido);
        verify(mailSender, timeout(500).times(1)).send(any(MimeMessage.class));
    }

    @Test
    void linkVencidoDevolve400ESenhaContinuaAMesma() throws Exception {
        User user = userRepository.findByUsername(username).orElseThrow();
        tokenRepository.save(RecuperacaoSenhaToken.emitir(TokenOpaco.hash("vencido"), user,
                Instant.now().minus(Duration.ofMinutes(31)), Duration.ofMinutes(30)));

        redefinir("vencido", senhaNova).andExpect(status().isBadRequest());

        login(senhaAtual).andExpect(status().isOk());
    }

    @Test
    void dadosInvalidosDevolvem400ComMensagens() throws Exception {
        pedirLink("nao-e-email").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.email").value("E-mail inválido"));
        redefinir("qualquer", "123").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.novaSenha").value("A senha deve ter entre 6 e 100 caracteres"));
        verify(mailSender, never()).send(any(MimeMessage.class));
    }

    private ResultActions pedirLink(String destino) throws Exception {
        return enviar(RECUPERAR, "{\"email\":\"%s\"}".formatted(destino));
    }

    private ResultActions redefinir(String token, String senha) throws Exception {
        return enviar(REDEFINIR, "{\"token\":\"%s\",\"novaSenha\":\"%s\"}".formatted(token, senha));
    }

    private ResultActions login(String senha) throws Exception {
        return enviar("/api/auth/login", "{\"username\":\"%s\",\"password\":\"%s\"}".formatted(username, senha));
    }

    private ResultActions enviar(String url, String json) throws Exception {
        return mockMvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String tokenDoEmail() throws Exception {
        ArgumentCaptor<MimeMessage> enviado = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender, timeout(5000)).send(enviado.capture());
        assertThat(enviado.getValue().getAllRecipients()[0]).hasToString(email);
        Matcher link = LINK.matcher(conteudo(enviado.getValue()));
        assertThat(link.find()).isTrue();
        return link.group(1);
    }

    /** Texto das partes já decodificado (o corpo bruto pode estar em quoted-printable). */
    private static String conteudo(jakarta.mail.Part parte) throws Exception {
        Object corpo = parte.getContent();
        if (corpo instanceof jakarta.mail.Multipart partes) {
            StringBuilder texto = new StringBuilder();
            for (int i = 0; i < partes.getCount(); i++) {
                texto.append(conteudo(partes.getBodyPart(i))).append('\n');
            }
            return texto.toString();
        }
        return corpo.toString();
    }
}
