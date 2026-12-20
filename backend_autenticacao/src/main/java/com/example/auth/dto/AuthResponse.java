package com.example.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Corpo da resposta de login. O refresh token não vem aqui: vai no cookie HttpOnly. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {
    private String accessToken;
    // Sem @Builder.Default o Lombok ignora o valor inicial e o builder deixa o campo nulo
    @Builder.Default
    private String tokenType = "Bearer";
    private Long expiresIn;
    private String username;
    private String email;
    private String role;
}