package com.example.auth.config;

import com.example.auth.entity.Role;
import com.example.auth.entity.User;
import com.example.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Cria os usuários de teste (admin/admin123 e user/user123) só se ainda não existirem.
 * Como o PostgreSQL guarda os dados, isso acontece apenas na primeira subida.
 * Para não criar (ex.: produção): app.usuarios-teste.criar=false
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.usuarios-teste.criar", havingValue = "true", matchIfMissing = true)
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        criarSeNaoExistir("admin", "admin@example.com", "admin123", Role.ROLE_ADMIN);
        criarSeNaoExistir("user", "user@example.com", "user123", Role.ROLE_USER);
    }

    private void criarSeNaoExistir(String username, String email, String senha, Role role) {
        if (userRepository.existsByUsername(username)) {
            log.info("Usuário de teste '{}' já existe, nada a fazer", username);
            return;
        }
        userRepository.save(User.builder()
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(senha))
                .role(role)
                .build());
        log.info("Usuário de teste criado: {} / {}", username, senha);
    }
}
