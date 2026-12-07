package com.example.cadastro.service;

import com.example.cadastro.dto.ProcedimentoRequest;
import com.example.cadastro.dto.ProcedimentoResponse;
import com.example.cadastro.exception.ProcedimentoJaCadastradoException;
import com.example.cadastro.model.Procedimento;
import com.example.cadastro.repository.ProcedimentoRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import com.example.cadastro.exception.RecursoNaoEncontradoException;
import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class ProcedimentoServiceTest {

    @Mock
    private ProcedimentoRepository repository;

    @InjectMocks
    private ProcedimentoService service;

    @Test
    void deveCadastrarComNomeSemEspacosEDataDeCadastro() {
        when(repository.existsByNomeIgnoreCase("Limpeza de pele")).thenReturn(false);
        when(repository.save(any(Procedimento.class))).thenAnswer(inv -> {
            Procedimento p = inv.getArgument(0);
            p.setId("1");
            return p;
        });

        ProcedimentoResponse resposta = service.cadastrar(new ProcedimentoRequest(
                "  Limpeza de pele  ", new BigDecimal("150.00"), 60, "  Limpeza profunda  "));

        ArgumentCaptor<Procedimento> salvo = ArgumentCaptor.forClass(Procedimento.class);
        verify(repository).save(salvo.capture());
        assertThat(salvo.getValue().getNome()).isEqualTo("Limpeza de pele");
        assertThat(salvo.getValue().getDescricao()).isEqualTo("Limpeza profunda");
        assertThat(salvo.getValue().getDataCadastro()).isNotNull();

        assertThat(resposta.id()).isEqualTo("1");
        assertThat(resposta.valor()).isEqualByComparingTo("150.00");
        assertThat(resposta.duracaoMinutos()).isEqualTo(60);
    }

    @Test
    void descricaoEmBrancoViraNula() {
        when(repository.existsByNomeIgnoreCase("Escova")).thenReturn(false);
        when(repository.save(any(Procedimento.class))).thenAnswer(inv -> inv.getArgument(0));

        ProcedimentoResponse resposta = service.cadastrar(new ProcedimentoRequest("Escova", new BigDecimal("50"), 40, "   "));

        assertThat(resposta.descricao()).isNull();
    }

    @Test
    void naoDeveCadastrarNomeRepetido() {
        when(repository.existsByNomeIgnoreCase("Escova")).thenReturn(true);

        assertThatThrownBy(() -> service.cadastrar(new ProcedimentoRequest("Escova", new BigDecimal("50"), 40, null)))
                .isInstanceOf(ProcedimentoJaCadastradoException.class)
                .hasMessage("Já existe um procedimento cadastrado com o nome Escova");
        verify(repository, never()).save(any());
    }

    @Test
    void buscaComNomeVazioListaTodos() {
        when(repository.findAllByOrderByNomeAsc()).thenReturn(List.of(Procedimento.builder().nome("Escova").build()));

        assertThat(service.buscarPorNome("  ")).extracting(ProcedimentoResponse::nome).containsExactly("Escova");
        verify(repository, never()).findByNomeContainingIgnoreCaseOrderByNomeAsc(any());
    }

    @Test
    void buscaPorNomeUsaTextoSemEspacos() {
        when(repository.findByNomeContainingIgnoreCaseOrderByNomeAsc("pele"))
                .thenReturn(List.of(Procedimento.builder().nome("Limpeza de pele").build()));

        assertThat(service.buscarPorNome(" pele ")).extracting(ProcedimentoResponse::nome).containsExactly("Limpeza de pele");
    }

    @Test
    void buscarPorIdInexistenteLancaNaoEncontrado() {
        when(repository.findById("x")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.buscarPorId("x"))
                .isInstanceOf(RecursoNaoEncontradoException.class)
                .hasMessage("Procedimento não encontrado: x");
    }
}
