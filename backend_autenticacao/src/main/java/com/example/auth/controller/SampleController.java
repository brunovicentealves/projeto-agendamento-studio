package com.example.auth.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Exemplos", description = "Endpoints de exemplo para demonstrar controle de acesso por papel")
public class SampleController {

    @Operation(summary = "Endpoint público", description = "Não requer autenticação. Útil para health checks.")
    @ApiResponse(responseCode = "200", description = "Mensagem de sucesso")
    @GetMapping("/public")
    public Map<String, String> publicEndpoint() {
        return Map.of("message", "This is a public endpoint - no authentication required");
    }

    @Operation(summary = "Endpoint de usuário", description = "Requer token JWT com papel ROLE_USER.")
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Acesso concedido"),
            @ApiResponse(responseCode = "403", description = "Papel insuficiente")
    })
    @GetMapping("/user")
    @PreAuthorize("hasRole('USER')")
    public Map<String, Object> userEndpoint(Authentication authentication) {
        return Map.of(
                "message", "This is a USER endpoint",
                "username", authentication.getName(),
                "authorities", authentication.getAuthorities()
        );
    }

    @Operation(summary = "Endpoint de administrador", description = "Requer token JWT com papel ROLE_ADMIN.")
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Acesso concedido"),
            @ApiResponse(responseCode = "403", description = "Papel insuficiente")
    })
    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> adminEndpoint(Authentication authentication) {
        return Map.of(
                "message", "This is an ADMIN endpoint",
                "username", authentication.getName(),
                "authorities", authentication.getAuthorities()
        );
    }
}