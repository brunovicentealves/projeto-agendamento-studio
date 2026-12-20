package com.example.auth.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;

/**
 * Gera e confere o access token (JWT) que abre as APIs.
 * <p>
 * O refresh token não é JWT: é um valor aleatório guardado no banco ({@code RefreshTokenService}),
 * para poder ser trocado a cada renovação e revogado no logout.
 */
@Service
public class JwtService {

    /** Claim que diz para que serve o token: as APIs só aceitam "access". */
    public static final String CLAIM_TIPO = "type";
    public static final String TIPO_ACCESS = "access";

    @Value("${app.jwt.secret}")
    private String secretKey;

    @Value("${app.jwt.expiration}")
    private long jwtExpiration;

    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        return claimsResolver.apply(extractAllClaims(token));
    }

    public String generateToken(UserDetails userDetails) {
        return generateToken(new HashMap<>(), userDetails);
    }

    public String generateToken(Map<String, Object> extraClaims, UserDetails userDetails) {
        long agora = System.currentTimeMillis();
        return Jwts.builder()
                .claims(extraClaims)
                .claim(CLAIM_TIPO, TIPO_ACCESS)
                .subject(userDetails.getUsername())
                .issuedAt(new Date(agora))
                .expiration(new Date(agora + jwtExpiration))
                .signWith(getSignInKey(), Jwts.SIG.HS256)
                .compact();
    }

    /** Tempo de validade do access token, em milissegundos (vai no "expiresIn" da resposta). */
    public long getJwtExpiration() {
        return jwtExpiration;
    }

    /**
     * Access token válido do usuário. A leitura dos claims já confere assinatura e expiração
     * (lança JwtException se falhar). Token sem o tipo "access" é recusado.
     */
    public boolean isAccessTokenValid(String token, UserDetails userDetails) {
        Claims claims = extractAllClaims(token);
        return userDetails.getUsername().equals(claims.getSubject())
                && TIPO_ACCESS.equals(claims.get(CLAIM_TIPO, String.class));
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSignInKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private SecretKey getSignInKey() {
        return Keys.hmacShaKeyFor(Decoders.BASE64.decode(secretKey));
    }
}
