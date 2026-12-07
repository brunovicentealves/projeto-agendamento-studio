package com.example.cadastro.service;

import com.example.cadastro.dto.PageResponse;
import com.example.cadastro.model.Pessoa;
import com.example.cadastro.repository.PessoaRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PessoaServiceTest {

    @Mock
    private PessoaRepository repository;

    @InjectMocks
    private PessoaService service;

    @Test
    void deveBuscarOrdenadoPorNomeERetornarDadosDaPagina() {
        Pessoa maria = Pessoa.builder().nome("Maria").build();
        when(repository.buscar(eq("mar"), any(Pageable.class)))
                .thenAnswer(inv -> new PageImpl<>(List.of(maria), inv.<Pageable>getArgument(1), 11));

        PageResponse<Pessoa> resposta = service.buscar("mar", 1, 5);

        ArgumentCaptor<Pageable> pageable = ArgumentCaptor.forClass(Pageable.class);
        verify(repository).buscar(eq("mar"), pageable.capture());
        assertThat(pageable.getValue().getPageNumber()).isEqualTo(1);
        assertThat(pageable.getValue().getPageSize()).isEqualTo(5);
        assertThat(pageable.getValue().getSort()).isEqualTo(Sort.by("nome").ascending());

        assertThat(resposta.conteudo()).containsExactly(maria);
        assertThat(resposta.totalElementos()).isEqualTo(11);
        assertThat(resposta.totalPaginas()).isEqualTo(3);
    }

    @Test
    void deveAjustarPaginaETamanhoForaDosLimites() {
        when(repository.buscar(any(), any(Pageable.class)))
                .thenAnswer(inv -> new PageImpl<>(List.of(), inv.<Pageable>getArgument(1), 0));

        service.buscar(null, -3, 500);

        ArgumentCaptor<Pageable> pageable = ArgumentCaptor.forClass(Pageable.class);
        verify(repository).buscar(eq(null), pageable.capture());
        assertThat(pageable.getValue().getPageNumber()).isZero();
        assertThat(pageable.getValue().getPageSize()).isEqualTo(PessoaService.TAMANHO_MAXIMO_PAGINA);
    }
}
