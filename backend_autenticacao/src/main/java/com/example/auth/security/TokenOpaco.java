package com.example.auth.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Token aleatório de 256 bits, sem informação dentro. Quem recebe fica com o valor
 * e o banco guarda só o hash. Usado no refresh token e no link de recuperação de senha.
 */
public final class TokenOpaco {

    private static final int TAMANHO_BYTES = 32;
    private static final SecureRandom RANDOM = new SecureRandom();

    private TokenOpaco() {
    }

    public static String gerar() {
        byte[] bytes = new byte[TAMANHO_BYTES];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String hash(String valor) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(valor.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível", e);
        }
    }
}
