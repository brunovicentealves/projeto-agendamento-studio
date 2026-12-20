package com.example.auth.dto;

/**
 * Resultado de login, cadastro ou renovação: o corpo da resposta (com o access token)
 * e o refresh token, que o controller coloca no cookie HttpOnly e nunca no JSON.
 */
public record SessaoAutenticada(AuthResponse resposta, String refreshToken) {
}
