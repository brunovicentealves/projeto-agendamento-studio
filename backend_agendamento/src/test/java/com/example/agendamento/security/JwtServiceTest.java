package com.example.agendamento.security;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private final JwtService jwtService = new JwtService(JwtTestTokens.SECRET);

    @Test
    void deveRetornarUsuarioQuandoTokenValido() {
        assertThat(jwtService.extractValidUsername(JwtTestTokens.valid("admin"))).contains("admin");
    }

    @Test
    void deveRejeitarTokenExpirado() {
        assertThat(jwtService.extractValidUsername(JwtTestTokens.expired("admin"))).isEmpty();
    }

    @Test
    void deveRejeitarTokenAssinadoComOutraChave() {
        assertThat(jwtService.extractValidUsername(JwtTestTokens.signedWithAnotherKey("admin"))).isEmpty();
    }

    @Test
    void deveRejeitarTokenMalformado() {
        assertThat(jwtService.extractValidUsername("isso-nao-e-um-jwt")).isEmpty();
        assertThat(jwtService.extractValidUsername("")).isEmpty();
    }

    @Test
    void deveRejeitarRefreshToken() {
        assertThat(jwtService.extractValidUsername(JwtTestTokens.refresh("admin"))).isEmpty();
    }

    @Test
    void deveRejeitarTokenSemTipo() {
        assertThat(jwtService.extractValidUsername(JwtTestTokens.withoutType("admin"))).isEmpty();
    }
}
