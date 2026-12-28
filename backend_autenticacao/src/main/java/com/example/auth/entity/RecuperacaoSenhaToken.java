package com.example.auth.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Duration;
import java.time.Instant;

/**
 * Link de recuperação de senha enviado por e-mail. O banco guarda só o hash (SHA-256) do token.
 * O uso é único: ao trocar a senha, os links do usuário são apagados.
 */
@Entity
@Table(name = "recuperacao_senha_tokens")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RecuperacaoSenhaToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "expires_at", nullable = false, updatable = false)
    private Instant expiresAt;

    public static RecuperacaoSenhaToken emitir(String tokenHash, User user, Instant agora, Duration validade) {
        RecuperacaoSenhaToken token = new RecuperacaoSenhaToken();
        token.tokenHash = tokenHash;
        token.user = user;
        token.createdAt = agora;
        token.expiresAt = agora.plus(validade);
        return token;
    }

    public boolean isExpirado(Instant agora) {
        return !expiresAt.isAfter(agora);
    }
}
