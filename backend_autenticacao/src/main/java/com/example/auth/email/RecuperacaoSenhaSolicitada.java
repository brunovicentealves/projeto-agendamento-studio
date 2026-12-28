package com.example.auth.email;

import java.time.Duration;

/** Publicado quando um link de recuperação é criado. Carrega o token, então nunca deve ir para o log. */
public record RecuperacaoSenhaSolicitada(String username, String email, String token, Duration validade) {

    @Override
    public String toString() {
        return "RecuperacaoSenhaSolicitada[username=" + username + "]";
    }
}
