package com.example.auth.service;

import com.example.auth.entity.RefreshToken;
import com.example.auth.entity.User;
import com.example.auth.exception.TokenInvalidoException;
import com.example.auth.repository.RefreshTokenRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Refresh tokens guardados no banco:
 * <ul>
 *   <li>emitir: valor aleatório de 256 bits; o banco guarda só o hash;</li>
 *   <li>rotacionar: o token usado é revogado e o chamador emite outro;</li>
 *   <li>reaproveitar um token já revogado é sinal de roubo: todos os tokens do usuário são revogados;</li>
 *   <li>revogar: logout.</li>
 * </ul>
 */
@Slf4j
@Service
public class RefreshTokenService {

    private static final int TAMANHO_BYTES = 32;

    private final RefreshTokenRepository repository;
    private final Clock clock;
    private final Duration validade;
    private final SecureRandom random = new SecureRandom();

    public RefreshTokenService(RefreshTokenRepository repository, Clock clock,
                               @Value("${app.jwt.refresh-expiration}") long validadeMillis) {
        this.repository = repository;
        this.clock = clock;
        this.validade = Duration.ofMillis(validadeMillis);
    }

    public Duration getValidade() {
        return validade;
    }

    /** Cria um refresh token para o usuário e devolve o valor (que só existe aqui e no cookie). */
    @Transactional
    public String emitir(User user) {
        byte[] bytes = new byte[TAMANHO_BYTES];
        random.nextBytes(bytes);
        String valor = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        repository.save(RefreshToken.emitir(hash(valor), user, Instant.now(clock), validade));
        return valor;
    }

    /**
     * Confere o token, revoga e devolve o dono, para o chamador emitir um par novo.
     * noRollbackFor: a revogação geral por reaproveitamento precisa ficar gravada mesmo com o erro.
     */
    @Transactional(noRollbackFor = TokenInvalidoException.class)
    public User rotacionar(String valor) {
        Instant agora = Instant.now(clock);
        RefreshToken token = buscar(valor);
        if (token.isRevogado()) {
            int revogados = repository.revogarTodosDoUsuario(token.getUser(), agora);
            log.warn("Refresh token já revogado foi reaproveitado (usuário {}). {} sessão(ões) encerrada(s).",
                    token.getUser().getUsername(), revogados);
            throw new TokenInvalidoException("Refresh token já utilizado");
        }
        if (token.isExpirado(agora)) {
            throw new TokenInvalidoException("Refresh token expirado");
        }
        token.revogar(agora);
        return token.getUser();
    }

    /** Logout: revoga o token, se existir. Token desconhecido não é erro (a sessão já acabou). */
    @Transactional
    public void revogar(String valor) {
        repository.buscarPorHash(hash(valor)).ifPresent(token -> token.revogar(Instant.now(clock)));
    }

    /** Uma vez por dia apaga os tokens vencidos, para a tabela não crescer para sempre. */
    @Scheduled(cron = "${app.jwt.limpeza-cron:0 0 3 * * *}")
    @Transactional
    public void apagarExpirados() {
        int apagados = repository.apagarExpiradosAntesDe(Instant.now(clock));
        log.info("Limpeza de refresh tokens: {} vencido(s) apagado(s)", apagados);
    }

    private RefreshToken buscar(String valor) {
        if (valor == null || valor.isBlank()) {
            throw new TokenInvalidoException("Refresh token ausente");
        }
        return repository.buscarPorHash(hash(valor))
                .orElseThrow(() -> new TokenInvalidoException("Refresh token inválido"));
    }

    static String hash(String valor) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(valor.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível", e);
        }
    }
}
