import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Procedimento, ProcedimentoRequest } from '../models/procedimento.model';

@Injectable({
  providedIn: 'root'
})
export class ProcedimentoService {
  private readonly apiUrl = 'http://localhost:8081/api/procedimentos';

  constructor(private http: HttpClient) {}

  cadastrar(procedimento: ProcedimentoRequest): Observable<Procedimento> {
    return this.http.post<Procedimento>(this.apiUrl, procedimento);
  }

  listar(): Observable<Procedimento[]> {
    return this.http.get<Procedimento[]>(this.apiUrl);
  }

  /** Nome contém o texto, sem diferenciar maiúsculas. Texto vazio devolve todos. */
  buscarPorNome(nome: string): Observable<Procedimento[]> {
    const params = new HttpParams().set('nome', nome);
    return this.http.get<Procedimento[]>(`${this.apiUrl}/busca`, { params });
  }
}
