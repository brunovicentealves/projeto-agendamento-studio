package com.example.agendamento.client;

import java.util.Optional;

/**
 * Consulta clientes e procedimentos no backend_cadastro.
 * Interface separada da implementação HTTP para o serviço ser testado sem rede.
 */
public interface CadastroClient {

    /** Vazio se o cliente não existir. */
    Optional<ClienteResumo> buscarCliente(String id);

    /** Vazio se o procedimento não existir. */
    Optional<ProcedimentoResumo> buscarProcedimento(String id);
}
