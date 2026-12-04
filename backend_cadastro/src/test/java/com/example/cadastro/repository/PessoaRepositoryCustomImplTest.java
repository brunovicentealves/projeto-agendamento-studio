package com.example.cadastro.repository;

import org.bson.Document;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.query.Criteria;

import java.util.List;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;

class PessoaRepositoryCustomImplTest {

    @Test
    void termoVazioNaoFiltra() {
        assertThat(PessoaRepositoryCustomImpl.criarFiltro(null)).isNull();
        assertThat(PessoaRepositoryCustomImpl.criarFiltro("   ")).isNull();
    }

    @Test
    void textoBuscaNosCincoCampos() {
        List<?> condicoes = condicoes(PessoaRepositoryCustomImpl.criarFiltro("maria"));
        assertThat(condicoes).hasSize(5);
    }

    @Test
    void numerosTambemBuscamCpfETelefoneSemPontuacao() {
        List<?> condicoes = condicoes(PessoaRepositoryCustomImpl.criarFiltro("12345678"));
        assertThat(condicoes).hasSize(7);

        Pattern cpfSemPontuacao = (Pattern) ((Document) condicoes.get(5)).get("cpf");
        assertThat(cpfSemPontuacao.matcher("123.456.789-00").find()).isTrue();
    }

    @Test
    void caracteresEspeciaisSaoTratadosComoTexto() {
        Pattern nome = (Pattern) ((Document) condicoes(PessoaRepositoryCustomImpl.criarFiltro("a.*b")).get(0)).get("nome");
        assertThat(nome.matcher("xxa.*bxx").find()).isTrue();
        assertThat(nome.matcher("aXXXb").find()).isFalse();
    }

    private static List<?> condicoes(Criteria criteria) {
        return (List<?>) criteria.getCriteriaObject().get("$or");
    }
}
