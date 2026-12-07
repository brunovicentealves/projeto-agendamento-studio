package com.example.agendamento.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import javax.crypto.SecretKey;
import java.util.Date;

/** Gera tokens nos testes do mesmo jeito que o backend_autenticacao gera. */
public final class JwtTestTokens {

    public static final String SECRET =
            "Y29tcGxleC1zZWNyZXQta2V5LWZvci1qd3QtdG9rZW4tZ2VuZXJhdGlvbi1hbmQtdmFsaWRhdGlvbi1pbi1zcHJpbmctYm9vdC1hcHA=";

    private static final String OTHER_SECRET =
            "b3V0cmEtY2hhdmUtc2VjcmV0YS1xdWUtbmFvLWUtYS1kby1zZXJ2aWNvLWRlLWF1dGVudGljYWNhby0xMjM0NQ==";

    private JwtTestTokens() {
    }

    public static String valid(String username) {
        return build(username, SECRET, 60_000);
    }

    public static String expired(String username) {
        return build(username, SECRET, -60_000);
    }

    public static String signedWithAnotherKey(String username) {
        return build(username, OTHER_SECRET, 60_000);
    }

    private static String build(String username, String secret, long ttlMillis) {
        SecretKey key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .subject(username)
                .issuedAt(new Date(now - 120_000))
                .expiration(new Date(now + ttlMillis))
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }
}
