package com.example.auth.controller;

import com.example.auth.exception.TokenInvalidoException;
import com.example.auth.dto.AuthRequest;
import com.example.auth.dto.AuthResponse;
import com.example.auth.dto.LoginRequest;
import com.example.auth.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Autenticação", description = "Endpoints de registro, login e refresh de token JWT")
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class AuthController {

    private final AuthService authService;

    @Operation(summary = "Registrar novo usuário", description = "Cria um novo usuário no sistema com papel ROLE_USER.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Usuário registrado com sucesso", content = @Content(schema = @Schema(implementation = AuthResponse.class), examples = @ExampleObject(name = "Sucesso", value = """
                    {
                      "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
                      "refreshToken": "eyJhbGciOiJIUzI1NiJ9...",
                      "tokenType": "Bearer",
                      "expiresIn": 86400000,
                      "username": "bruno",
                      "email": "bruno@example.com",
                      "role": "ROLE_USER"
                    }
                    """))),
            @ApiResponse(responseCode = "400", description = "Dados inválidos ou usuário/email já existe", content = @Content(schema = @Schema(type = "string"))),
            @ApiResponse(responseCode = "500", description = "Erro interno do servidor")
    })
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody AuthRequest request) {
        return ResponseEntity.ok(authService.register(request));
    }

    @Operation(summary = "Login do usuário", description = "Autentica o usuário e retorna token de acesso (JWT) e token de refresh.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Login realizado com sucesso", content = @Content(schema = @Schema(implementation = AuthResponse.class), examples = @ExampleObject(name = "Sucesso", value = """
                    {
                      "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
                      "refreshToken": "eyJhbGciOiJIUzI1NiJ9...",
                      "tokenType": "Bearer",
                      "expiresIn": 86400000,
                      "username": "user",
                      "email": "user@example.com",
                      "role": "ROLE_USER"
                    }
                    """))),
            @ApiResponse(responseCode = "400", description = "Credenciais inválidas", content = @Content(schema = @Schema(type = "string"))),
            @ApiResponse(responseCode = "403", description = "Acesso proibido", content = @Content(schema = @Schema(type = "string")))
    })
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @Operation(summary = "Renovar token de acesso", description = "Obtém um novo access token e refresh token usando o refresh token enviado no header Authorization.")
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Token renovado com sucesso", content = @Content(schema = @Schema(implementation = AuthResponse.class))),
            @ApiResponse(responseCode = "400", description = "Token inválido ou expirado", content = @Content(schema = @Schema(type = "string"))),
            @ApiResponse(responseCode = "403", description = "Header Authorization ausente ou inválido", content = @Content(schema = @Schema(type = "string")))
    })
    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refreshToken(
            @Parameter(description = "Refresh token no formato Bearer", example = "Bearer eyJhbGciOiJIUzI1NiJ9...")
            @RequestHeader("Authorization") String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new TokenInvalidoException("Envie o refresh token no header Authorization: Bearer <token>");
        }
        String refreshToken = authHeader.substring(7);
        return ResponseEntity.ok(authService.refreshToken(refreshToken));
    }

    @Operation(summary = "Obter dados do usuário autenticado", description = "Retorna informações do usuário que está autenticado com o token JWT.")
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Dados do usuário", content = @Content(schema = @Schema(implementation = AuthResponse.class))),
            @ApiResponse(responseCode = "401", description = "Não autenticado", content = @Content(schema = @Schema(type = "string")))
    })
    @GetMapping("/me")
    public ResponseEntity<AuthResponse> getCurrentUser(Authentication authentication) {
        String username = authentication.getName();
        return ResponseEntity.ok(AuthResponse.builder()
                .username(username)
                .build());
    }
}