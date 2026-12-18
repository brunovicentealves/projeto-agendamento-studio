import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EstatisticaMensal, FaturamentoMensal } from '../models/estatistica.model';

/** Estatísticas de agendamentos para o dashboard (backend_agendamento). O token vai pelo AuthInterceptor. */
@Injectable({
  providedIn: 'root'
})
export class EstatisticaService {
  private readonly apiUrl = 'http://localhost:8082/api/agendamentos/estatisticas';

  constructor(private http: HttpClient) {}

  /** Resumo do mês (AAAA-MM). Sem mês, a API usa o mês atual. */
  mensal(mes?: string): Observable<EstatisticaMensal> {
    const params = mes ? new HttpParams().set('mes', mes) : new HttpParams();
    return this.http.get<EstatisticaMensal>(`${this.apiUrl}/mensal`, { params });
  }

  /** Faturamento do mês (AAAA-MM) do usuário logado. Sem mês, a API usa o mês atual. */
  meuFaturamento(mes?: string): Observable<FaturamentoMensal> {
    const params = mes ? new HttpParams().set('mes', mes) : new HttpParams();
    return this.http.get<FaturamentoMensal>(`${this.apiUrl}/faturamento`, { params });
  }

  /** Meses (AAAA-MM) que têm agendamentos, do mais recente ao mais antigo. */
  mesesComAgendamentos(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/meses`);
  }
}
