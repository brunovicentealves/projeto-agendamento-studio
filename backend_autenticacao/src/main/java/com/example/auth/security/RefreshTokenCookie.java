package com.example.auth.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Cookie do refresh token: HttpOnly (o JavaScript do front não lê, então um XSS não rouba),
 * SameSite=Strict (outro site não consegue usar) e só enviado para /api/auth.
 * Em produção com HTTPS, ligue app.auth.refresh-cookie.secure=true.
 */
@Component
public class RefreshTokenCookie {

    public static final String NOME = "refresh_token";
    private static final String CAMINHO = "/api/auth";

    private final boolean secure;

    public RefreshTokenCookie(@Value("${app.auth.refresh-cookie.secure:false}") boolean secure) {
        this.secure = secure;
    }

    public ResponseCookie criar(String valor, Duration validade) {
        return base(valor).maxAge(validade).build();
    }

    /** Cookie vazio com validade zero: o navegador apaga. */
    public ResponseCookie apagar() {
        return base("").maxAge(Duration.ZERO).build();
    }

    private ResponseCookie.ResponseCookieBuilder base(String valor) {
        return ResponseCookie.from(NOME, valor)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Strict")
                .path(CAMINHO);
    }
}
