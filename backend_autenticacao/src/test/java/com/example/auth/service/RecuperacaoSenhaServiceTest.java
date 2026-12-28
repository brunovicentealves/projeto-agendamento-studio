package com.example.auth.service;

import com.example.auth.email.EnviadorEmail;
import com.example.auth.email.RecuperacaoSenhaSolicitada;
import com.example.auth.entity.RecuperacaoSenhaToken;
import com.example.auth.entity.Role;
import com.example.auth.entity.User;
import com.example.auth.exception.EmailIndisponivelException;
import com.example.auth.exception.LinkRecuperacaoInvalidoException;
import com.example.auth.repository.RecuperacaoSenhaTokenRepository;
import com.example.auth.repository.UserRepository;
import com.example.auth.security.TokenOpaco;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecuperacaoSenhaServiceTest {

    private static final Instant AGORA = Instant.parse("2026-12-28T12:00:00Z");
    private static final Duration VALIDADE = Duration.ofMinutes(30);
    private static final Duration INTERVALO = Duration.ofMinutes(1);

    private static final String HASH_ATUAL = UUID.randomUUID().toString();

    @Mock
    private UserRepository userRepository;
    @Mock
    private RecuperacaoSenhaTokenRepository tokenRepository;
    @Mock
    private RefreshTokenService refreshTokenService;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private EnviadorEmail enviadorEmail;
    @Mock
    private ApplicationEventPublisher eventos;

    private RecuperacaoSenhaService service;
    private final User maria = User.builder().id(1L).username("maria").email("maria@email.com")
            .password(HASH_ATUAL).role(Role.ROLE_USER).build();

    @BeforeEach
    void setUp() {
        service = new RecuperacaoSenhaService(userRepository, tokenRepository, refreshTokenService, passwordEncoder,
                enviadorEmail, eventos, Clock.fixed(AGORA, ZoneOffset.UTC), VALIDADE, INTERVALO);
    }

    @Test
    void solicitarGuardaSoOHashEPublicaOTokenParaOEmail() {
        when(enviadorEmail.isConfigurado()).thenReturn(true);
        when(userRepository.findAllByEmailIgnoreCase("MARIA@email.com")).thenReturn(List.of(maria));

        service.solicitar("MARIA@email.com");

        ArgumentCaptor<RecuperacaoSenhaToken> salvo = ArgumentCaptor.forClass(RecuperacaoSenhaToken.class);
        ArgumentCaptor<RecuperacaoSenhaSolicitada> evento = ArgumentCaptor.forClass(RecuperacaoSenhaSolicitada.class);
        verify(tokenRepository).save(salvo.capture());
        verify(eventos).publishEvent(evento.capture());
        String token = evento.getValue().token();
        assertThat(salvo.getValue().getTokenHash()).isEqualTo(TokenOpaco.hash(token)).isNotEqualTo(token);
        assertThat(salvo.getValue().getExpiresAt()).isEqualTo(AGORA.plus(VALIDADE));
        assertThat(evento.getValue().email()).isEqualTo("maria@email.com");
        assertThat(evento.getValue().toString()).doesNotContain(token);
    }

    @Test
    void solicitarParaEmailDesconhecidoNaoFazNadaENaoDaErro() {
        when(enviadorEmail.isConfigurado()).thenReturn(true);
        when(userRepository.findAllByEmailIgnoreCase("ninguem@email.com")).thenReturn(List.of());

        service.solicitar("ninguem@email.com");

        verifyNoInteractions(tokenRepository, eventos);
    }

    @Test
    void solicitarDeNovoEmMenosDeUmMinutoNaoMandaOutroEmail() {
        when(enviadorEmail.isConfigurado()).thenReturn(true);
        when(userRepository.findAllByEmailIgnoreCase("maria@email.com")).thenReturn(List.of(maria));
        when(tokenRepository.existsByUserAndCreatedAtAfter(maria, AGORA.minus(INTERVALO))).thenReturn(true);

        service.solicitar("maria@email.com");

        verify(tokenRepository, never()).save(any());
        verifyNoInteractions(eventos);
    }

    @Test
    void semContaDeEmailConfiguradaAvisaSemProcurarOUsuario() {
        when(enviadorEmail.isConfigurado()).thenReturn(false);

        assertThatThrownBy(() -> service.solicitar("maria@email.com")).isInstanceOf(EmailIndisponivelException.class);
        verifyNoInteractions(userRepository);
    }

    @Test
    void redefinirTrocaASenhaApagaOsLinksEEncerraAsSessoes() {
        tokenNoBanco("valor", AGORA.minusSeconds(60));
        when(tokenRepository.apagarTodosDoUsuario(maria)).thenReturn(1);
        when(passwordEncoder.encode("nova-senha")).thenReturn("hash-novo");

        service.redefinir("valor", "nova-senha");

        assertThat(maria.getPassword()).isEqualTo("hash-novo");
        verify(refreshTokenService).revogarTodos(maria);
    }

    @Test
    void linkVencidoNaoTrocaASenha() {
        tokenNoBanco("vencido", AGORA.minus(VALIDADE));
        assertLinkRecusado("vencido");
    }

    @Test
    void linkDesconhecidoNaoTrocaASenha() {
        when(tokenRepository.buscarPorHash(any())).thenReturn(Optional.empty());
        assertLinkRecusado("inventado");
    }

    @Test
    void linkUsadoAoMesmoTempoPorOutraRequisicaoNaoTrocaASenha() {
        tokenNoBanco("valor", AGORA.minusSeconds(60));
        when(tokenRepository.apagarTodosDoUsuario(maria)).thenReturn(0);
        assertLinkRecusado("valor");
    }

    @Test
    void limpezaApagaOsVencidos() {
        service.apagarExpirados();
        verify(tokenRepository).apagarExpiradosAntesDe(AGORA);
    }

    private void assertLinkRecusado(String valor) {
        assertThatThrownBy(() -> service.redefinir(valor, "nova-senha"))
                .isInstanceOf(LinkRecuperacaoInvalidoException.class);
        assertThat(maria.getPassword()).isEqualTo(HASH_ATUAL);
        verifyNoInteractions(refreshTokenService);
    }

    private void tokenNoBanco(String valor, Instant emitidoEm) {
        when(tokenRepository.buscarPorHash(TokenOpaco.hash(valor)))
                .thenReturn(Optional.of(RecuperacaoSenhaToken.emitir(TokenOpaco.hash(valor), maria, emitidoEm, VALIDADE)));
    }
}
