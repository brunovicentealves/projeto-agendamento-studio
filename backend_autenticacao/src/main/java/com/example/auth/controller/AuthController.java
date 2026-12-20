package com.example.auth.controller;

import com.example.auth.exception.TokenInvalidoException;
import com.example.auth.dto.AuthRequest;
import com.example.auth.dto.AuthResponse;
import com.example.auth.dto.LoginRequest;
import com.example.auth.dto.SessaoAutenticada;
import com.example.auth.security.RefreshTokenCookie;
import com.example.auth.service.RefreshTokenService;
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
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Autenticação", description = "Registro, login, renovação da sessão e logout")
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class AuthController {

    private final AuthService authService;
    private final RefreshTokenService refreshTokenService;
    private final RefreshTokenCookie refreshTokenCookie;

    @Operation(summary = "Registrar novo usuário",
            description = "Cria um novo usuário com papel ROLE_USER e já abre a sessão: access token no corpo "
                    + "e refresh token no cookie HttpOnly refresh_token.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Usuário registrado", content = @Content(schema = @Schema(implementation = AuthResponse.class))),
            @ApiResponse(responseCode = "400", description = "Dados inválidos"),
            @ApiResponse(responseCode = "409", description = "Usuário ou e-mail já existe")
    })
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody AuthRequest request) {
        return comCookie(authService.register(request));
    }

    @Operation(summary = "Login do usuário",
            description = "Devolve o access token (JWT, 15 minutos) no corpo e o refresh token (1 dia) "
                    + "no cookie HttpOnly refresh_token, que o JavaScript do front não consegue ler.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Login realizado", content = @Content(schema = @Schema(implementation = AuthResponse.class), examples = @ExampleObject(name = "Sucesso", value = """
                    {
                      "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
                      "tokenType": "Bearer",
                      "expiresIn": 900000,
                      "username": "user",
                      "email": "user@example.com",
                      "role": "ROLE_USER"
                    }
                    """))),
            @ApiResponse(responseCode = "401", description = "Usuário ou senha inválidos")
    })
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return comCookie(authService.login(request));
    }

    @Operation(summary = "Renovar a sessão",
            description = "Usa o refresh token do cookie refresh_token: devolve um access token novo e troca o cookie "
                    + "por um refresh token novo. O token usado deixa de valer; se alguém tentar usá-lo de novo, "
                    + "todas as sessões do usuário são encerradas.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sessão renovada", content = @Content(schema = @Schema(implementation = AuthResponse.class))),
            @ApiResponse(responseCode = "401", description = "Cookie ausente, token inválido, expirado ou já usado")
    })
    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refreshToken(
            @Parameter(hidden = true) @CookieValue(name = RefreshTokenCookie.NOME, required = false) String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new TokenInvalidoException("Refresh token ausente");
        }
        return comCookie(authService.refreshToken(refreshToken));
    }

    @Operation(summary = "Sair", description = "Revoga o refresh token do cookie e apaga o cookie. Sem cookie, só responde 204.")
    @ApiResponse(responseCode = "204", description = "Sessão encerrada")
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @Parameter(hidden = true) @CookieValue(name = RefreshTokenCookie.NOME, required = false) String refreshToken) {
        authService.logout(refreshToken);
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookie.apagar().toString())
                .build();
    }

    private ResponseEntity<AuthResponse> comCookie(SessaoAutenticada sessao) {
        String cookie = refreshTokenCookie.criar(sessao.refreshToken(), refreshTokenService.getValidade()).toString();
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie)
                .body(sessao.resposta());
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