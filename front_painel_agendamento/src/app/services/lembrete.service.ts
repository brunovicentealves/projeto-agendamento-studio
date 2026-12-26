import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { Agendamento } from '../models/agendamento.model';
import { Lembrete } from '../models/lembrete.model';
import { AgendamentoService } from './agendamento.service';
import { PessoaService } from './pessoa.service';

/** Junta os agendamentos do dia (backend_agendamento) com o telefone dos clientes (backend_cadastro). */
@Injectable({
  providedIn: 'root'
})
export class LembreteService {
  private readonly agendamentoService = inject(AgendamentoService);
  private readonly pessoaService = inject(PessoaService);

  /** Um lembrete por cliente com horário ativo no dia (AAAA-MM-DD), de todo o salão, em ordem de horário. */
  lembretesDoDia(data: string): Observable<Lembrete[]> {
    return this.agendamentoService.agendamentosDoDia(data).pipe(
      switchMap(agendamentos => {
        const porCliente = agruparAtivosPorCliente(agendamentos);
        return porCliente.length === 0 ? of([]) : forkJoin(porCliente.map(lista => this.montarLembrete(lista)));
      })
    );
  }

  private montarLembrete(agendamentos: Agendamento[]): Observable<Lembrete> {
    const { clienteId, clienteNome } = agendamentos[0];
    return this.buscarTelefone(clienteId).pipe(
      map(telefone => ({ clienteId, clienteNome, telefone, agendamentos }))
    );
  }

  /** Cliente que não existe mais (404) fica sem telefone; qualquer outra falha sobe para a tela avisar. */
  private buscarTelefone(clienteId: string): Observable<string | null> {
    return this.pessoaService.buscarPorId(clienteId).pipe(
      map(pessoa => pessoa.telefone || null),
      catchError((erro: HttpErrorResponse) => erro.status === 404 ? of(null) : throwError(() => erro))
    );
  }
}

/** Só os AGENDADO (cancelado não recebe lembrete), agrupados por cliente e em ordem de horário. */
function agruparAtivosPorCliente(agendamentos: Agendamento[]): Agendamento[][] {
  const grupos = new Map<string, Agendamento[]>();
  agendamentos
    .filter(agendamento => agendamento.status === 'AGENDADO')
    .sort((a, b) => a.horarioInicio.localeCompare(b.horarioInicio))
    .forEach(agendamento =>
      grupos.set(agendamento.clienteId, [...(grupos.get(agendamento.clienteId) ?? []), agendamento]));
  return [...grupos.values()];
}
