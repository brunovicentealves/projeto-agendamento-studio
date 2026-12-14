import { HttpErrorResponse } from '@angular/common/http';
import { FormControl } from '@angular/forms';
import {
  dataIso, dataNaoPassada, deMinutos, emMinutos, horarioDeFuncionamento, mensagemDeErro, quantidadeDeItens
} from './agendamento.validators';

describe('agendamento.validators', () => {
  const hoje = () => new Date(2026, 11, 13, 22, 0); // 13/12/2026 22:00 no fuso local

  it('dataIso usa o dia local', () => {
    expect(dataIso(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('converte horário em minutos e de volta', () => {
    expect(emMinutos('14:30')).toBe(870);
    expect(deMinutos(870)).toBe('14:30');
    expect(deMinutos(8 * 60 + 5)).toBe('08:05');
  });

  describe('dataNaoPassada', () => {
    const validar = (valor: string) => dataNaoPassada(hoje)(new FormControl(valor));

    it('aceita hoje e datas futuras', () => {
      expect(validar('2026-12-13')).toBeNull();
      expect(validar('2027-01-01')).toBeNull();
    });

    it('recusa ontem', () => {
      expect(validar('2026-12-12')).toEqual({ dataPassada: true });
    });

    it('não reclama de campo vazio (fica para o required)', () => {
      expect(validar('')).toBeNull();
    });
  });

  describe('horarioDeFuncionamento', () => {
    const validar = (valor: string) => horarioDeFuncionamento('08:00', '20:00')(new FormControl(valor));

    it('aceita da abertura até antes do fechamento', () => {
      expect(validar('08:00')).toBeNull();
      expect(validar('19:55')).toBeNull();
    });

    it('recusa antes de abrir e a partir do fechamento', () => {
      expect(validar('07:59')).not.toBeNull();
      expect(validar('20:00')).not.toBeNull();
      expect(validar('22:00')?.['foraDoHorario']).toEqual({ abertura: '08:00', fechamento: '20:00' });
    });
  });

  describe('quantidadeDeItens', () => {
    const validar = (valor: string[]) => quantidadeDeItens(1, 10)(new FormControl(valor));

    it('aceita de 1 a 10', () => {
      expect(validar(['a'])).toBeNull();
      expect(validar(Array.from({ length: 10 }, (_, i) => `p${i}`))).toBeNull();
    });

    it('recusa vazio e mais de 10', () => {
      expect(validar([])).toEqual({ poucosItens: { minimo: 1 } });
      expect(validar(Array.from({ length: 11 }, (_, i) => `p${i}`))).toEqual({ muitosItens: { maximo: 10 } });
    });
  });

  describe('mensagemDeErro', () => {
    const erro = (status: number, mensagem?: string) =>
      new HttpErrorResponse({ status, error: mensagem ? { status, mensagem } : null });

    it('usa a mensagem da API em 400, 409 e 422', () => {
      expect(mensagemDeErro(erro(409, 'O cliente já tem um agendamento neste dia das 14:00 às 14:45.')))
        .toBe('O cliente já tem um agendamento neste dia das 14:00 às 14:45.');
      expect(mensagemDeErro(erro(400, 'Dados inválidos'))).toBe('Dados inválidos');
      expect(mensagemDeErro(erro(422, 'Cliente não encontrado: c1'))).toBe('Cliente não encontrado: c1');
    });

    it('explica serviço indisponível (503), com ou sem mensagem da API', () => {
      expect(mensagemDeErro(erro(503))).toContain('indisponível');
      expect(mensagemDeErro(erro(503, 'Cadastro fora do ar'))).toBe('Cadastro fora do ar');
    });

    it('explica falta de conexão (status 0) e erros desconhecidos', () => {
      expect(mensagemDeErro(erro(0))).toContain('Não foi possível falar com o servidor');
      expect(mensagemDeErro(erro(500))).toBe('Erro ao agendar. Tente novamente.');
    });
  });
});
