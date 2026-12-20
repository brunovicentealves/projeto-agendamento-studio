package com.example.auth.service;

import com.example.auth.dto.AuthRequest;
import com.example.auth.dto.AuthResponse;
import com.example.auth.dto.LoginRequest;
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
        when(jwtService.generateToken(any(User.class))).thenReturn("access");
        when(jwtService.generateRefreshToken(any(User.class))).thenReturn("refresh");

        AuthResponse resposta = authService.register(new AuthRequest("maria", "maria@email.com", "senha123"));

        ArgumentCaptor<User> salvo = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(salvo.capture());
        assertThat(salvo.getValue().getPassword()).isEqualTo("hash");
        assertThat(salvo.getValue().getRole()).isEqualTo(Role.ROLE_USER);

        assertThat(resposta.getAccessToken()).isEqualTo("access");
        assertThat(resposta.getRefreshToken()).isEqualTo("refresh");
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
        when(jwtService.generateRefreshToken(maria)).thenReturn("refresh");

        AuthResponse resposta = authService.login(new LoginRequest("maria", "senha123"));

        ArgumentCaptor<UsernamePasswordAuthenticationToken> credenciais =
                ArgumentCaptor.forClass(UsernamePasswordAuthenticationToken.class);
        verify(authenticationManager).authenticate(credenciais.capture());
        assertThat(credenciais.getValue().getName()).isEqualTo("maria");
        assertThat(credenciais.getValue().getCredentials()).isEqualTo("senha123");
        assertThat(resposta.getAccessToken()).isEqualTo("access");
    }

    @Test
    void loginComSenhaErradaNaoGeraToken() {
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("Bad credentials"));

        assertThatThrownBy(() -> authService.login(new LoginRequest("maria", "errada")))
                .isInstanceOf(BadCredentialsException.class);
        verify(jwtService, never()).generateToken(any());
    }

    @Test
    void refreshValidoGeraNovosTokens() {
        when(jwtService.extractUsername("refresh-antigo")).thenReturn("maria");
        when(userRepository.findByUsername("maria")).thenReturn(Optional.of(maria));
        when(jwtService.isRefreshTokenValid("refresh-antigo", maria)).thenReturn(true);
        when(jwtService.generateToken(maria)).thenReturn("novo-access");
        when(jwtService.generateRefreshToken(maria)).thenReturn("novo-refresh");

        AuthResponse resposta = authService.refreshToken("refresh-antigo");

        assertThat(resposta.getAccessToken()).isEqualTo("novo-access");
        assertThat(resposta.getRefreshToken()).isEqualTo("novo-refresh");
    }

    @Test
    void refreshInvalidoEhRecusado() {
        when(jwtService.extractUsername("refresh-ruim")).thenReturn("maria");
        when(userRepository.findByUsername("maria")).thenReturn(Optional.of(maria));
        when(jwtService.isRefreshTokenValid("refresh-ruim", maria)).thenReturn(false);

        assertThatThrownBy(() -> authService.refreshToken("refresh-ruim"))
                .isInstanceOf(TokenInvalidoException.class);
    }

    @Test
    void refreshExpiradoOuMalFormadoViraTokenInvalido() {
        when(jwtService.extractUsername("lixo")).thenThrow(new io.jsonwebtoken.MalformedJwtException("mal formado"));

        assertThatThrownBy(() -> authService.refreshToken("lixo"))
                .isInstanceOf(TokenInvalidoException.class)
                .hasMessage("Refresh token inválido ou expirado");
    }

    @Test
    void refreshDeUsuarioQueNaoExisteMaisEhRecusado() {
        when(jwtService.extractUsername("refresh-orfao")).thenReturn("apagado");
        when(userRepository.findByUsername("apagado")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.refreshToken("refresh-orfao"))
                .isInstanceOf(TokenInvalidoException.class);
    }
}
