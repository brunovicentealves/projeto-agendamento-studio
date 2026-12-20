package com.example.auth.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Duration;
import java.time.Instant;

/**
 * Refresh token emitido no login. O banco guarda só o hash (SHA-256) do valor:
 * quem ler a tabela não consegue usar os tokens.
 * <p>
 * Cada renovação revoga o token usado e emite outro (rotação). O logout revoga o token atual.
 */
@Entity
@Table(name = "refresh_tokens")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RefreshToken {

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

    @Column(name = "revoked_at")
    private Instant revokedAt;

    public static RefreshToken emitir(String tokenHash, User user, Instant agora, Duration validade) {
        RefreshToken token = new RefreshToken();
        token.tokenHash = tokenHash;
        token.user = user;
        token.createdAt = agora;
        token.expiresAt = agora.plus(validade);
        return token;
    }

    public boolean isRevogado() {
        return revokedAt != null;
    }

    public boolean isExpirado(Instant agora) {
        return !expiresAt.isAfter(agora);
    }

    /** Revogar de novo não muda a data da primeira revogação. */
    public void revogar(Instant agora) {
        if (revokedAt == null) {
            revokedAt = agora;
        }
    }
}
