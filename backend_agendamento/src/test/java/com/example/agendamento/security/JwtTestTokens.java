package com.example.agendamento.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import javax.crypto.SecretKey;
import java.util.Date;

/** Gera tokens nos testes do mesmo jeito que o backend_autenticacao gera. */
public final class JwtTestTokens {

    public static final String SECRET =
            "YWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFh";

    private static final String OTHER_SECRET =
            "b3V0cmEtY2hhdmUtc2VjcmV0YS1xdWUtbmFvLWUtYS1kby1zZXJ2aWNvLWRlLWF1dGVudGljYWNhby0xMjM0NQ==";

    private JwtTestTokens() {
    }

    public static String valid(String username) {
        return build(username, SECRET, 60_000, "access");
    }

    public static String expired(String username) {
        return build(username, SECRET, -60_000, "access");
    }

    public static String signedWithAnotherKey(String username) {
        return build(username, OTHER_SECRET, 60_000, "access");
    }

    /** Refresh token válido: não pode abrir a API. */
    public static String refresh(String username) {
        return build(username, SECRET, 60_000, "refresh");
    }

    /** Token assinado certo, mas sem o claim "type" (como os emitidos antes da mudança). */
    public static String withoutType(String username) {
        return build(username, SECRET, 60_000, null);
    }

    private static String build(String username, String secret, long ttlMillis, String tipo) {
        SecretKey key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        long now = System.currentTimeMillis();
        var builder = Jwts.builder();
        if (tipo != null) {
            builder.claim("type", tipo);
        }
        return builder
                .subject(username)
                .issuedAt(new Date(now - 120_000))
                .expiration(new Date(now + ttlMillis))
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }
}
