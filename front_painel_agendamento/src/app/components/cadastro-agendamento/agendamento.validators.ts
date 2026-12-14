import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Mesmas regras do backend_agendamento (application.properties). */
export const HORARIO_ABERTURA = '08:00';
export const HORARIO_FECHAMENTO = '20:00';
export const MAXIMO_PROCEDIMENTOS = 10;

/** Date -> "AAAA-MM-DD" no fuso do navegador (toISOString usaria UTC e poderia virar o dia). */
export function dataIso(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

/** "14:30" -> 870 */
export function emMinutos(horario: string): number {
  const [horas, minutos] = horario.split(':').map(Number);
  return horas * 60 + minutos;
}

/** 870 -> "14:30" */
export function deMinutos(totalMinutos: number): string {
  const horas = String(Math.floor(totalMinutos / 60)).padStart(2, '0');
  const minutos = String(totalMinutos % 60).padStart(2, '0');
  return `${horas}:${minutos}`;
}

/** Data "AAAA-MM-DD" não pode ser antes de hoje. {@code hoje} é injetável para os testes. */
export function dataNaoPassada(hoje: () => Date = () => new Date()): ValidatorFn {
  return (controle: AbstractControl): ValidationErrors | null => {
    const valor: string | null = controle.value;
    if (!valor) {
      return null;
    }
    // "AAAA-MM-DD" compara certo como texto
    return valor < dataIso(hoje()) ? { dataPassada: true } : null;
  };
}

/** Horário de início dentro do funcionamento: a partir da abertura e antes do fechamento. */
export function horarioDeFuncionamento(abertura = HORARIO_ABERTURA, fechamento = HORARIO_FECHAMENTO): ValidatorFn {
  return (controle: AbstractControl): ValidationErrors | null => {
    const valor: string | null = controle.value;
    if (!valor) {
      return null;
    }
    const minutos = emMinutos(valor);
    return minutos < emMinutos(abertura) || minutos >= emMinutos(fechamento)
      ? { foraDoHorario: { abertura, fechamento } }
      : null;
  };
}

/** Lista com pelo menos {@code minimo} e no máximo {@code maximo} itens. */
export function quantidadeDeItens(minimo: number, maximo: number): ValidatorFn {
  return (controle: AbstractControl): ValidationErrors | null => {
    const quantidade = (controle.value as unknown[] | null)?.length ?? 0;
    if (quantidade < minimo) {
      return { poucosItens: { minimo } };
    }
    return quantidade > maximo ? { muitosItens: { maximo } } : null;
  };
}

/** Mensagem para o usuário a partir do erro HTTP da API de agendamento. */
export function mensagemDeErro(erro: HttpErrorResponse): string {
  const mensagemDaApi: string | undefined = erro.error?.mensagem;
  switch (erro.status) {
    case 0:
      return 'Não foi possível falar com o servidor de agendamento. Verifique a conexão e tente novamente.';
    case 503:
      return mensagemDaApi || 'O cadastro de clientes e procedimentos está indisponível no momento. Tente novamente em instantes.';
    case 400:
    case 409:
    case 422:
      return mensagemDaApi || 'Não foi possível agendar. Confira os dados e tente novamente.';
    default:
      return 'Erro ao agendar. Tente novamente.';
  }
}
