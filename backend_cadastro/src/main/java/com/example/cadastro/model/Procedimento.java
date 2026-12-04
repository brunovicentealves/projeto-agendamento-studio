package com.example.cadastro.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Procedimento estético oferecido pelo salão (ex.: limpeza de pele, escova). */
@Document(collection = "procedimentos")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Procedimento {

    @Id
    private String id;

    private String nome;

    private BigDecimal valor;

    /** Tempo do procedimento, em minutos. */
    private Integer duracaoMinutos;

    private String descricao;

    private LocalDateTime dataCadastro;
}
