package com.example.auth.service;

import com.example.auth.dto.AuthRequest;
import com.example.auth.dto.AuthResponse;
import com.example.auth.dto.LoginRequest;
import com.example.auth.dto.SessaoAutenticada;
import com.example.auth.entity.Role;
import com.example.auth.entity.User;
import com.example.auth.exception.TokenInvalidoException;
import com.example.auth.exception.UsuarioJaCadastradoException;
import com.example.auth.repository.UserRepository;
import com.example.auth.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;
    @Mock
    private RefreshTokenService refreshTokenService;
    @Mock
    private AuthenticationManager authenticationManager;

    @InjectMocks
    private AuthService authService;

    private final User maria = User.builder()
            .username("maria").email("maria@email.com").password("hash").role(Role.ROLE_USER).build();

    @Test
    void registerSalvaComSenhaCriptografadaEPerfilUser() {
        when(userRepository.existsByUsername("maria")).thenReturn(false);
        when(userRepository.existsByEmail("maria@email.com")).thenReturn(false);
        when(passwordEncoder.encode("senha123")).thenReturn("hash");
        when(userRepository.save(any(User.class))).thenAnswer(chamada -> chamada.getArgument(0));
        when(jwtService.generateToken(any(User.class))).thenReturn("access");
        when(jwtService.getJwtExpiration()).thenReturn(900_000L);
        when(refreshTokenService.emitir(any(User.class))).thenReturn("refresh");

        SessaoAutenticada sessao = authService.register(new AuthRequest("maria", "maria@email.com", "senha123"));
        AuthResponse resposta = sessao.resposta();

        ArgumentCaptor<User> salvo = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(salvo.capture());
        assertThat(salvo.getValue().getPassword()).isEqualTo("hash");
        assertThat(salvo.getValue().getRole()).isEqualTo(Role.ROLE_USER);

        assertThat(resposta.getAccessToken()).isEqualTo("access");
        assertThat(resposta.getTokenType()).isEqualTo("Bearer");
        assertThat(resposta.getExpiresIn()).isEqualTo(900_000L);
        assertThat(sessao.refreshToken()).isEqualTo("refresh");
        assertThat(resposta.getUsername()).isEqualTo("maria");
        assertThat(resposta.getRole()).isEqualTo("ROLE_USER");
    }

    @Test
    void registerRecusaUsernameRepetido() {
        when(userRepository.existsByUsername("maria")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(new AuthRequest("maria", "outro@email.com", "senha123")))
                .isInstanceOf(UsuarioJaCadastradoException.class)
                .hasMessage("Este nome de usuário já está em uso");
        verify(userRepository, never()).save(any());
    }

    @Test
    void registerRecusaEmailRepetido() {
        when(userRepository.existsByUsername("maria")).thenReturn(false);
        when(userRepository.existsByEmail("maria@email.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(new AuthRequest("maria", "maria@email.com", "senha123")))
                .isInstanceOf(UsuarioJaCadastradoException.class)
                .hasMessage("Este e-mail já está cadastrado");
        verify(userRepository, never()).save(any());
    }

    @Test
    void loginAutenticaEDevolveTokens() {
        when(userRepository.findByUsername("maria")).thenReturn(Optional.of(maria));
        when(jwtService.generateToken(maria)).thenReturn("access");
        when(refreshTokenService.emitir(maria)).thenReturn("refresh");

        SessaoAutenticada sessao = authService.login(new LoginRequest("maria", "senha123"));
        AuthResponse resposta = sessao.resposta();

        ArgumentCaptor<UsernamePasswordAuthenticationToken> credenciais =
                ArgumentCaptor.forClass(UsernamePasswordAuthenticationToken.class);
        verify(authenticationManager).authenticate(credenciais.capture());
        assertThat(credenciais.getValue().getName()).isEqualTo("maria");
        assertThat(credenciais.getValue().getCredentials()).isEqualTo("senha123");
        assertThat(resposta.getAccessToken()).isEqualTo("access");
        assertThat(sessao.refreshToken()).isEqualTo("refresh");
    }

    @Test
    void loginComSenhaErradaNaoGeraToken() {
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("Bad credentials"));

        assertThatThrownBy(() -> authService.login(new LoginRequest("maria", "errada")))
                .isInstanceOf(BadCredentialsException.class);
        verify(jwtService, never()).generateToken(any());
        verify(refreshTokenService, never()).emitir(any());
    }

    @Test
    void refreshTrocaORefreshTokenPorUmNovo() {
        when(refreshTokenService.rotacionar("refresh-antigo")).thenReturn(maria);
        when(jwtService.generateToken(maria)).thenReturn("novo-access");
        when(refreshTokenService.emitir(maria)).thenReturn("novo-refresh");

        SessaoAutenticada sessao = authService.refreshToken("refresh-antigo");

        assertThat(sessao.resposta().getAccessToken()).isEqualTo("novo-access");
        assertThat(sessao.refreshToken()).isEqualTo("novo-refresh");
    }

    @Test
    void refreshRecusadoNaoGeraTokens() {
        when(refreshTokenService.rotacionar("refresh-ruim")).thenThrow(new TokenInvalidoException("Refresh token inválido"));

        assertThatThrownBy(() -> authService.refreshToken("refresh-ruim"))
                .isInstanceOf(TokenInvalidoException.class);
        verify(jwtService, never()).generateToken(any());
        verify(refreshTokenService, never()).emitir(any());
    }

    @Test
    void logoutRevogaORefreshToken() {
        authService.logout("refresh-atual");

        verify(refreshTokenService).revogar("refresh-atual");
    }

    @Test
    void logoutSemCookieNaoFazNada() {
        authService.logout(null);
        authService.logout(" ");

        verify(refreshTokenService, never()).revogar(any());
    }
}
