package com.example.agendamento.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

/** Lê o token JWT da requisição atual (guardado pelo JwtAuthenticationFilter). */
public final class TokenAtual {

    private TokenAtual() {
    }

    public static Optional<String> obter() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getCredentials() instanceof String token && !token.isBlank()) {
            return Optional.of(token);
        }
        return Optional.empty();
    }
}
