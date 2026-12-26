import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Pessoa } from '../models/pessoa.model';
import { PageResponse } from '../models/page-response.model';

@Injectable({
  providedIn: 'root'
})
export class PessoaService {
  private apiUrl = 'http://localhost:8081/api/pessoas';

  constructor(private http: HttpClient) {}

  cadastrarPessoa(pessoaData: any): Observable<any> {
    return this.http.post(this.apiUrl, pessoaData);
  }

  listarPessoas(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  /** 404 se o cliente não existir. */
  buscarPorId(id: string): Observable<Pessoa> {
    return this.http.get<Pessoa>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }

  /** Busca paginada: o termo filtra por nome, e-mail, CPF, telefone ou cidade. */
  buscarPessoas(termo: string, pagina: number, tamanho: number): Observable<PageResponse<Pessoa>> {
    let params = new HttpParams()
      .set('pagina', pagina)
      .set('tamanho', tamanho);
    if (termo) {
      params = params.set('termo', termo);
    }
    return this.http.get<PageResponse<Pessoa>>(`${this.apiUrl}/busca`, { params });
  }
}
