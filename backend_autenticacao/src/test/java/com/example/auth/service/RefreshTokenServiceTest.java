package com.example.auth.service;

import com.example.auth.entity.RefreshToken;
import com.example.auth.entity.Role;
import com.example.auth.entity.User;
import com.example.auth.exception.TokenInvalidoException;
import com.example.auth.repository.RefreshTokenRepository;
import com.example.auth.security.TokenOpaco;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    private static final Instant AGORA = Instant.parse("2026-12-20T12:00:00Z");
    private static final Duration UM_DIA = Duration.ofDays(1);

    @Mock
    private RefreshTokenRepository repository;

    private RefreshTokenService service;
    private final User maria = User.builder().id(1L).username("maria").email("maria@email.com")
            .password("hash").role(Role.ROLE_USER).build();

    @BeforeEach
    void setUp() {
        service = new RefreshTokenService(repository, Clock.fixed(AGORA, ZoneOffset.UTC), UM_DIA.toMillis());
    }

    @Test
    void emitirGuardaSoOHashComValidadeDeUmDia() {
        String valor = service.emitir(maria);

        ArgumentCaptor<RefreshToken> salvo = ArgumentCaptor.forClass(RefreshToken.class);
        verify(repository).save(salvo.capture());
        assertThat(valor).hasSizeGreaterThanOrEqualTo(43);   // 32 bytes em base64url
        assertThat(salvo.getValue().getTokenHash()).isEqualTo(TokenOpaco.hash(valor)).isNotEqualTo(valor);
        assertThat(salvo.getValue().getUser()).isEqualTo(maria);
        assertThat(salvo.getValue().getExpiresAt()).isEqualTo(AGORA.plus(UM_DIA));
    }

    @Test
    void cadaEmissaoGeraUmValorDiferente() {
        assertThat(service.emitir(maria)).isNotEqualTo(service.emitir(maria));
    }

    @Test
    void rotacionarRevogaOTokenUsadoEDevolveODono() {
        RefreshToken token = tokenNoBanco("valor", AGORA.minusSeconds(60));

        User dono = service.rotacionar("valor");

        assertThat(dono).isEqualTo(maria);
        assertThat(token.getRevokedAt()).isEqualTo(AGORA);
    }

    @Test
    void tokenJaRevogadoEncerraTodasAsSessoesDoUsuario() {
        RefreshToken token = tokenNoBanco("roubado", AGORA.minusSeconds(60));
        token.revogar(AGORA.minusSeconds(30));

        assertThatThrownBy(() -> service.rotacionar("roubado"))
                .isInstanceOf(TokenInvalidoException.class);
        verify(repository).revogarTodosDoUsuario(maria, AGORA);
    }

    @Test
    void tokenExpiradoEhRecusado() {
        tokenNoBanco("vencido", AGORA.minus(UM_DIA).minusSeconds(1));

        assertThatThrownBy(() -> service.rotacionar("vencido"))
                .isInstanceOf(TokenInvalidoException.class)
                .hasMessage("Refresh token expirado");
        verify(repository, never()).revogarTodosDoUsuario(any(), any());
    }

    @Test
    void tokenDesconhecidoEhRecusado() {
        when(repository.buscarPorHash(any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.rotacionar("inventado"))
                .isInstanceOf(TokenInvalidoException.class);
    }

    @Test
    void tokenVazioEhRecusadoSemConsultarOBanco() {
        assertThatThrownBy(() -> service.rotacionar(" ")).isInstanceOf(TokenInvalidoException.class);
        verify(repository, never()).buscarPorHash(any());
    }

    @Test
    void revogarMarcaODataDoLogout() {
        RefreshToken token = tokenNoBanco("atual", AGORA.minusSeconds(60));

        service.revogar("atual");

        assertThat(token.isRevogado()).isTrue();
    }

    @Test
    void limpezaApagaOsVencidos() {
        service.apagarExpirados();

        verify(repository).apagarExpiradosAntesDe(AGORA);
    }

    private RefreshToken tokenNoBanco(String valor, Instant emitidoEm) {
        RefreshToken token = RefreshToken.emitir(TokenOpaco.hash(valor), maria, emitidoEm, UM_DIA);
        when(repository.buscarPorHash(TokenOpaco.hash(valor))).thenReturn(Optional.of(token));
        return token;
    }
}
