package com.example.auth.service;

import com.example.auth.email.EnviadorEmail;
import com.example.auth.email.RecuperacaoSenhaSolicitada;
import com.example.auth.entity.RecuperacaoSenhaToken;
import com.example.auth.entity.User;
import com.example.auth.exception.EmailIndisponivelException;
import com.example.auth.exception.LinkRecuperacaoInvalidoException;
import com.example.auth.repository.RecuperacaoSenhaTokenRepository;
import com.example.auth.repository.UserRepository;
import com.example.auth.security.TokenOpaco;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/**
 * Recuperação de senha:
 * <ul>
 *   <li>solicitar: cria um link de uso único e dispara o e-mail. Quem chama nunca fica sabendo se o
 *       e-mail está cadastrado;</li>
 *   <li>redefinir: troca a senha, apaga os links do usuário e encerra as sessões abertas.</li>
 * </ul>
 */
@Slf4j
@Service
public class RecuperacaoSenhaService {

    private final UserRepository userRepository;
    private final RecuperacaoSenhaTokenRepository tokenRepository;
    private final RefreshTokenService refreshTokenService;
    private final PasswordEncoder passwordEncoder;
    private final EnviadorEmail enviadorEmail;
    private final ApplicationEventPublisher eventos;
    private final Clock clock;
    private final Duration validade;
    private final Duration intervaloEntrePedidos;

    public RecuperacaoSenhaService(UserRepository userRepository,
                                   RecuperacaoSenhaTokenRepository tokenRepository,
                                   RefreshTokenService refreshTokenService,
                                   PasswordEncoder passwordEncoder,
                                   EnviadorEmail enviadorEmail,
                                   ApplicationEventPublisher eventos,
                                   Clock clock,
                                   @Value("${app.recuperacao-senha.validade}") Duration validade,
                                   @Value("${app.recuperacao-senha.intervalo}") Duration intervaloEntrePedidos) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.refreshTokenService = refreshTokenService;
        this.passwordEncoder = passwordEncoder;
        this.enviadorEmail = enviadorEmail;
        this.eventos = eventos;
        this.clock = clock;
        this.validade = validade;
        this.intervaloEntrePedidos = intervaloEntrePedidos;
    }

    @Transactional
    public void solicitar(String email) {
        // Antes de procurar o usuário: o erro é igual para e-mail cadastrado ou não
        if (!enviadorEmail.isConfigurado()) {
            throw new EmailIndisponivelException();
        }
        userRepository.findAllByEmailIgnoreCase(email).forEach(this::enviarLink);
    }

    @Transactional
    public void redefinir(String valorToken, String novaSenha) {
        RecuperacaoSenhaToken token = tokenRepository.buscarPorHash(TokenOpaco.hash(valorToken))
                .filter(encontrado -> !encontrado.isExpirado(Instant.now(clock)))
                .orElseThrow(LinkRecuperacaoInvalidoException::new);
        User user = token.getUser();

        // Dois envios simultâneos do mesmo link: só quem apaga o token troca a senha
        if (tokenRepository.apagarTodosDoUsuario(user) == 0) {
            throw new LinkRecuperacaoInvalidoException();
        }
        user.setPassword(passwordEncoder.encode(novaSenha));
        refreshTokenService.revogarTodos(user);
        log.info("Senha redefinida pelo link de recuperação (usuário {})", user.getUsername());
    }

    /** Uma vez por dia apaga os links vencidos que ninguém usou. */
    @Scheduled(cron = "${app.recuperacao-senha.limpeza-cron:0 10 3 * * *}")
    @Transactional
    public void apagarExpirados() {
        int apagados = tokenRepository.apagarExpiradosAntesDe(Instant.now(clock));
        log.info("Limpeza de links de recuperação de senha: {} vencido(s) apagado(s)", apagados);
    }

    private void enviarLink(User user) {
        Instant agora = Instant.now(clock);
        if (tokenRepository.existsByUserAndCreatedAtAfter(user, agora.minus(intervaloEntrePedidos))) {
            log.info("Pedido de recuperação repetido em pouco tempo, ignorado (usuário {})", user.getUsername());
            return;
        }
        String valor = TokenOpaco.gerar();
        tokenRepository.save(RecuperacaoSenhaToken.emitir(TokenOpaco.hash(valor), user, agora, validade));
        eventos.publishEvent(new RecuperacaoSenhaSolicitada(user.getUsername(), user.getEmail(), valor, validade));
    }
}
