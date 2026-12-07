/** Procedimento estético como a API devolve. */
export interface Procedimento {
  id: string;
  nome: string;
  valor: number;
  duracaoMinutos: number;
  descricao?: string;
  dataCadastro: string;
}

/** Dados para cadastrar um procedimento. */
export interface ProcedimentoRequest {
  nome: string;
  valor: number;
  duracaoMinutos: number;
  descricao?: string;
}
