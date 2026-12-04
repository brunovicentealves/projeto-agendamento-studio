package com.example.cadastro.dto;

import org.springframework.data.domain.Page;

import java.util.List;

/**
 * Resposta paginada da API, com formato estável para o front
 * (independente da serialização interna do Page do Spring).
 */
public record PageResponse<T>(
        List<T> conteudo,
        int pagina,
        int tamanho,
        long totalElementos,
        int totalPaginas) {

    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages());
    }
}
