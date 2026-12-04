/** Resposta paginada devolvida pela API de cadastro. */
export interface PageResponse<T> {
  conteudo: T[];
  pagina: number;
  tamanho: number;
  totalElementos: number;
  totalPaginas: number;
}
