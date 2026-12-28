package com.example.auth.repository;

import com.example.auth.entity.RecuperacaoSenhaToken;
import com.example.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface RecuperacaoSenhaTokenRepository extends JpaRepository<RecuperacaoSenhaToken, Long> {

    @Query("select t from RecuperacaoSenhaToken t join fetch t.user where t.tokenHash = :hash")
    Optional<RecuperacaoSenhaToken> buscarPorHash(@Param("hash") String hash);

    boolean existsByUserAndCreatedAtAfter(User user, Instant limite);

    /** Devolve quantos apagou: zero quer dizer que outra requisição já usou o link. */
    @Modifying
    @Query("delete from RecuperacaoSenhaToken t where t.user = :user")
    int apagarTodosDoUsuario(@Param("user") User user);

    @Modifying
    @Query("delete from RecuperacaoSenhaToken t where t.expiresAt < :limite")
    int apagarExpiradosAntesDe(@Param("limite") Instant limite);
}
