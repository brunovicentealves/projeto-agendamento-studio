package com.example.auth.repository;

import com.example.auth.entity.RefreshToken;
import com.example.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    /** Já traz o usuário junto, para montar a resposta da renovação sem outra consulta. */
    @Query("select r from RefreshToken r join fetch r.user where r.tokenHash = :hash")
    Optional<RefreshToken> buscarPorHash(@Param("hash") String hash);

    /** Revoga todos os tokens ainda ativos do usuário (usado quando um token revogado é reaproveitado). */
    @Modifying
    @Query("update RefreshToken r set r.revokedAt = :agora where r.user = :user and r.revokedAt is null")
    int revogarTodosDoUsuario(@Param("user") User user, @Param("agora") Instant agora);

    @Modifying
    @Query("delete from RefreshToken r where r.expiresAt < :limite")
    int apagarExpiradosAntesDe(@Param("limite") Instant limite);
}
