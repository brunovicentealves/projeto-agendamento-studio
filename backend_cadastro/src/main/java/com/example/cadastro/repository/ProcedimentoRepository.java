package com.example.cadastro.repository;

import com.example.cadastro.model.Procedimento;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProcedimentoRepository extends MongoRepository<Procedimento, String> {

    boolean existsByNomeIgnoreCase(String nome);

    List<Procedimento> findAllByOrderByNomeAsc();

    /** Nome contém o texto, sem diferenciar maiúsculas (o Spring trata o texto como literal). */
    List<Procedimento> findByNomeContainingIgnoreCaseOrderByNomeAsc(String nome);
}
