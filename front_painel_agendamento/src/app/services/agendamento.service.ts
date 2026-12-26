import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Agendamento, AgendamentoRequest } from '../models/agendamento.model';

/** Chamadas à API do backend_agendamento. O token vai pelo AuthInterceptor. */
@Injectable({
  providedIn: 'root'
})
export class AgendamentoService {
  private readonly apiUrl = 'http://localhost:8082/api/agendamentos';

  constructor(private http: HttpClient) {}

  /** 201 criado | 400 dados inválidos | 409 choque de horário | 422 regra do salão | 503 cadastro fora do ar. */
  agendar(agendamento: AgendamentoRequest): Observable<Agendamento> {
    return this.http.post<Agendamento>(this.apiUrl, agendamento);
  }

  /** Agendamentos feitos pelo usuário logado entre as datas (AAAA-MM-DD, inclusive; no máximo 62 dias). */
  meusAgendamentos(inicio: string, fim: string): Observable<Agendamento[]> {
    const params = new HttpParams().set('inicio', inicio).set('fim', fim);
    return this.http.get<Agendamento[]>(`${this.apiUrl}/meus`, { params });
  }

  /** Agendamentos do dia (AAAA-MM-DD) de todo o salão, com qualquer status, em ordem de horário. */
  agendamentosDoDia(data: string): Observable<Agendamento[]> {
    return this.http.get<Agendamento[]>(this.apiUrl, { params: new HttpParams().set('data', data) });
  }

  /**
   * Cancela sem excluir: o agendamento fica com status CANCELADO, para o histórico.
   * 200 cancelado | 404 não encontrado | 422 já cancelado ou concluído.
   */
  cancelar(id: string): Observable<Agendamento> {
    return this.http.patch<Agendamento>(`${this.apiUrl}/${encodeURIComponent(id)}/cancelar`, {});
  }
}
