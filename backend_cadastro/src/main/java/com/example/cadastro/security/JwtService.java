package com.example.cadastro.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Optional;

/**
 * Valida os tokens JWT emitidos pelo backend_autenticacao.
 * <p>
 * Este serviço não gera tokens: ele só confere a assinatura (com a mesma chave
 * secreta do serviço de autenticação) e a data de expiração.
 */
@Service
public class JwtService {

    /** Claim gravado pelo backend_autenticacao: só o token "access" abre a API (o "refresh" não). */
    static final String CLAIM_TIPO = "type";
    static final String TIPO_ACCESS = "access";

    private final SecretKey signingKey;

    public JwtService(@Value("${app.jwt.secret}") String secret) {
        this.signingKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
    }

    /**
     * Devolve o usuário (subject) do token se ele for válido.
     * Token com assinatura inválida, expirado ou malformado devolve vazio.
     */
    public Optional<String> extractValidUsername(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            if (!TIPO_ACCESS.equals(claims.get(CLAIM_TIPO, String.class))) {
                return Optional.empty();   // refresh token ou token sem tipo
            }
            return Optional.ofNullable(claims.getSubject()).filter(subject -> !subject.isBlank());
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }
}
