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
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final AuthenticationManager authenticationManager;

    @Transactional
    public SessaoAutenticada register(AuthRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new UsuarioJaCadastradoException("Este nome de usuário já está em uso");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new UsuarioJaCadastradoException("Este e-mail já está cadastrado");
        }

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.ROLE_USER)
                .build();

        return novaSessao(userRepository.save(user));
    }

    @Transactional
    public SessaoAutenticada login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword()));

        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new BadCredentialsException("Usuário ou senha inválidos"));

        return novaSessao(user);
    }

    /** Troca o refresh token por um par novo; o usado fica revogado (rotação). */
    @Transactional(noRollbackFor = TokenInvalidoException.class)
    public SessaoAutenticada refreshToken(String refreshToken) {
        return novaSessao(refreshTokenService.rotacionar(refreshToken));
    }

    /** Encerra a sessão: o refresh token deixa de valer. O access token vence sozinho em poucos minutos. */
    public void logout(String refreshToken) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            refreshTokenService.revogar(refreshToken);
        }
    }

    private SessaoAutenticada novaSessao(User user) {
        AuthResponse resposta = AuthResponse.builder()
                .accessToken(jwtService.generateToken(user))
                .expiresIn(jwtService.getJwtExpiration())
                .username(user.getUsername())
                .email(user.getEmail())
                .role(user.getRole().name())
                .build();
        return new SessaoAutenticada(resposta, refreshTokenService.emitir(user));
    }
}
