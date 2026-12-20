package com.example.auth.security;

import com.example.auth.entity.Role;
import com.example.auth.entity.User;
import io.jsonwebtoken.ExpiredJwtException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {

    private static final String SECRET =
            "Y29tcGxleC1zZWNyZXQta2V5LWZvci1qd3QtdG9rZW4tZ2VuZXJhdGlvbi1hbmQtdmFsaWRhdGlvbi1pbi1zcHJpbmctYm9vdC1hcHA=";

    private JwtService jwtService;
    private final User maria = usuario("maria");

    @BeforeEach
    void setUp() {
        jwtService = new JwtService();
        ReflectionTestUtils.setField(jwtService, "secretKey", SECRET);
        ReflectionTestUtils.setField(jwtService, "jwtExpiration", 60_000L);
        ReflectionTestUtils.setField(jwtService, "refreshExpiration", 120_000L);
    }

    @Test
    void tokenGeradoTemOUsuarioComoSubject() {
        String token = jwtService.generateToken(maria);

        assertThat(jwtService.extractUsername(token)).isEqualTo("maria");
    }

    @Test
    void tokenEhValidoParaODonoEInvalidoParaOutroUsuario() {
        String token = jwtService.generateToken(maria);

        assertThat(jwtService.isAccessTokenValid(token, maria)).isTrue();
        assertThat(jwtService.isAccessTokenValid(token, usuario("joao"))).isFalse();
    }

    @Test
    void claimsExtrasVaoParaOToken() {
        String token = jwtService.generateToken(Map.of("perfil", "ADMIN"), maria);

        String perfil = jwtService.extractClaim(token, claims -> claims.get("perfil", String.class));

        assertThat(perfil).isEqualTo("ADMIN");
    }

    @Test
    void refreshTokenTambemIdentificaOUsuario() {
        String refresh = jwtService.generateRefreshToken(maria);

        assertThat(jwtService.extractUsername(refresh)).isEqualTo("maria");
        assertThat(jwtService.isRefreshTokenValid(refresh, maria)).isTrue();
    }

    @Test
    void refreshTokenNaoServeComoAccessToken() {
        String refresh = jwtService.generateRefreshToken(maria);

        assertThat(jwtService.isAccessTokenValid(refresh, maria)).isFalse();
    }

    @Test
    void accessTokenNaoServeComoRefreshToken() {
        String access = jwtService.generateToken(maria);

        assertThat(jwtService.isRefreshTokenValid(access, maria)).isFalse();
    }

    @Test
    void cadaTokenLevaOSeuTipo() {
        String tipoAccess = jwtService.extractClaim(jwtService.generateToken(maria), c -> c.get("type", String.class));
        String tipoRefresh = jwtService.extractClaim(jwtService.generateRefreshToken(maria), c -> c.get("type", String.class));

        assertThat(tipoAccess).isEqualTo("access");
        assertThat(tipoRefresh).isEqualTo("refresh");
    }

    @Test
    void tokenExpiradoEhRecusado() {
        ReflectionTestUtils.setField(jwtService, "jwtExpiration", -1_000L);
        String expirado = jwtService.generateToken(maria);

        assertThatThrownBy(() -> jwtService.isAccessTokenValid(expirado, maria))
                .isInstanceOf(ExpiredJwtException.class);
    }

    private static User usuario(String username) {
        return User.builder().username(username).email(username + "@email.com").password("x").role(Role.ROLE_USER).build();
    }
}
