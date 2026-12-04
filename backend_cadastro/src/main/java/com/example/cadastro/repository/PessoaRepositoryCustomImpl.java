package com.example.cadastro.repository;

import com.example.cadastro.model.Pessoa;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.support.PageableExecutionUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@RequiredArgsConstructor
public class PessoaRepositoryCustomImpl implements PessoaRepositoryCustom {

    private final MongoTemplate mongoTemplate;

    @Override
    public Page<Pessoa> buscar(String termo, Pageable pageable) {
        Query query = new Query();
        Criteria filtro = criarFiltro(termo);
        if (filtro != null) {
            query.addCriteria(filtro);
        }

        // Conta antes de aplicar a paginação, para o total considerar só o filtro
        long total = mongoTemplate.count(query, Pessoa.class);
        List<Pessoa> pessoas = mongoTemplate.find(query.with(pageable), Pessoa.class);

        return PageableExecutionUtils.getPage(pessoas, pageable, () -> total);
    }

    /** Monta o filtro "contém" (sem diferenciar maiúsculas) nos campos pesquisáveis. */
    static Criteria criarFiltro(String termo) {
        if (termo == null || termo.isBlank()) {
            return null;
        }
        String texto = termo.trim();
        Pattern contem = Pattern.compile(Pattern.quote(texto), Pattern.CASE_INSENSITIVE);

        List<Criteria> condicoes = new ArrayList<>(List.of(
                Criteria.where("nome").regex(contem),
                Criteria.where("email").regex(contem),
                Criteria.where("cpf").regex(contem),
                Criteria.where("telefone").regex(contem),
                Criteria.where("endereco.cidade").regex(contem)));

        // Permite achar CPF/telefone digitando só os números (ex.: "12345678" acha "123.456.78...")
        String digitos = texto.replaceAll("\\D", "");
        if (digitos.length() >= 2) {
            Pattern numeros = Pattern.compile(String.join("\\D*", digitos.split("")));
            condicoes.add(Criteria.where("cpf").regex(numeros));
            condicoes.add(Criteria.where("telefone").regex(numeros));
        }

        return new Criteria().orOperator(condicoes);
    }
}
