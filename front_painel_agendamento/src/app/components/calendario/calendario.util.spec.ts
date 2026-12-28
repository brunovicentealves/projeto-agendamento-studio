import { Agendamento } from '../../models/agendamento.model';
import {
  horasDoDia, inicioDaSemana, linhaDoDia, mesmoMes, navegar, periodoVisivel, porDia, posicionar, proximoHorario, somarDias
} from './calendario.util';

function agendamento(id: string, data: string, inicio: string, fim: string): Agendamento {
  return {
    id, clienteId: 'c1', clienteNome: `Cliente ${id}`, procedimentos: [], data,
    horarioInicio: inicio, horarioFim: fim, duracaoTotalMinutos: 0, valorTotal: 0,
    usuarioLogin: 'recepcao', status: 'AGENDADO', dataCriacao: ''
  };
}

describe('calendario.util', () => {

  describe('período visível', () => {
    it('semana vai de segunda a domingo', () => {
      // 16/12/2026 é quarta-feira
      const periodo = periodoVisivel('2026-12-16', 'semana');
      expect(periodo.inicio).toBe('2026-12-14');
      expect(periodo.fim).toBe('2026-12-20');
      expect(periodo.dias.length).toBe(7);
    });

    it('domingo pertence à semana que começou na segunda anterior', () => {
      expect(inicioDaSemana('2026-12-13')).toBe('2026-12-07');
      expect(inicioDaSemana('2026-12-14')).toBe('2026-12-14');
    });

    it('semana que atravessa a virada do ano', () => {
      const periodo = periodoVisivel('2027-01-01', 'semana');
      expect(periodo.inicio).toBe('2026-12-28');
      expect(periodo.fim).toBe('2027-01-03');
    });

    it('mês cobre semanas inteiras e cabe no limite de 62 dias da API', () => {
      const dezembro = periodoVisivel('2026-12-16', 'mes');
      expect(dezembro.inicio).toBe('2026-11-30'); // segunda antes do dia 1 (terça)
      expect(dezembro.fim).toBe('2027-01-03');    // domingo depois do dia 31 (quinta)
      expect(dezembro.dias.length).toBe(35);

      // mês que precisa de 6 semanas: agosto/2026 começa num sábado e termina numa segunda
      const agosto = periodoVisivel('2026-08-10', 'mes');
      expect(agosto.dias.length).toBe(42);
      expect(agosto.dias.length).toBeLessThanOrEqual(62);
    });

    it('somarDias atravessa meses e anos', () => {
      expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
      expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
    });
  });

  describe('navegação', () => {
    it('semana anda de 7 em 7 dias', () => {
      expect(navegar('2026-12-16', 'semana', 1)).toBe('2026-12-23');
      expect(navegar('2026-12-16', 'semana', -1)).toBe('2026-12-09');
    });

    it('mês vai para o dia 1 do mês vizinho (31/01 não pula fevereiro)', () => {
      expect(navegar('2026-01-31', 'mes', 1)).toBe('2026-02-01');
      expect(navegar('2026-12-16', 'mes', 1)).toBe('2027-01-01');
      expect(navegar('2026-01-15', 'mes', -1)).toBe('2025-12-01');
    });

    it('mesmoMes compara ano e mês', () => {
      expect(mesmoMes('2026-12-01', '2026-12-31')).toBeTrue();
      expect(mesmoMes('2026-11-30', '2026-12-01')).toBeFalse();
    });
  });

  describe('posição dos blocos', () => {
    it('topo e altura em % do dia de 08:00 a 20:00 (12h)', () => {
      const [bloco] = posicionar([agendamento('a', '2026-12-16', '14:00', '14:45')]);
      expect(bloco.topo).toBeCloseTo(50);           // 6h depois da abertura
      expect(bloco.altura).toBeCloseTo(45 / 720 * 100);
      expect(bloco.coluna).toBe(0);
      expect(bloco.totalColunas).toBe(1);
    });

    it('agendamentos que se sobrepõem ficam lado a lado', () => {
      const blocos = posicionar([
        agendamento('a', '2026-12-16', '10:00', '11:00'),
        agendamento('b', '2026-12-16', '10:30', '11:30')
      ]);
      const a = blocos.find(b => b.agendamento.id === 'a')!;
      const b = blocos.find(b => b.agendamento.id === 'b')!;
      expect([a.coluna, b.coluna]).toEqual([0, 1]);
      expect(a.totalColunas).toBe(2);
      expect(b.totalColunas).toBe(2);
    });

    it('um que só encosta no fim do outro não divide a largura', () => {
      const blocos = posicionar([
        agendamento('a', '2026-12-16', '10:00', '11:00'),
        agendamento('b', '2026-12-16', '11:00', '12:00')
      ]);
      expect(blocos.every(b => b.totalColunas === 1 && b.coluna === 0)).toBeTrue();
    });

    it('reaproveita a coluna liberada dentro do mesmo grupo', () => {
      // a 10-12 ocupa a coluna 0; b 10-11 vai para a 1; c 11-12 reaproveita a 1
      const blocos = posicionar([
        agendamento('a', '2026-12-16', '10:00', '12:00'),
        agendamento('b', '2026-12-16', '10:00', '11:00'),
        agendamento('c', '2026-12-16', '11:00', '12:00')
      ]);
      const coluna = (id: string) => blocos.find(b => b.agendamento.id === id)!.coluna;
      expect(coluna('a')).toBe(0);
      expect(coluna('b')).toBe(1);
      expect(coluna('c')).toBe(1);
      expect(blocos.every(b => b.totalColunas === 2)).toBeTrue();
    });

    it('grupos separados no mesmo dia têm colunas próprias', () => {
      const blocos = posicionar([
        agendamento('a', '2026-12-16', '09:00', '10:00'),
        agendamento('b', '2026-12-16', '09:30', '10:30'),
        agendamento('c', '2026-12-16', '15:00', '16:00')
      ]);
      expect(blocos.find(b => b.agendamento.id === 'c')!.totalColunas).toBe(1);
      expect(blocos.find(b => b.agendamento.id === 'a')!.totalColunas).toBe(2);
    });
  });

  it('porDia agrupa e ordena por horário', () => {
    const mapa = porDia([
      agendamento('b', '2026-12-16', '15:00', '16:00'),
      agendamento('a', '2026-12-16', '09:00', '10:00'),
      agendamento('c', '2026-12-17', '10:00', '11:00')
    ]);
    expect(mapa.get('2026-12-16')!.map(a => a.id)).toEqual(['a', 'b']);
    expect(mapa.get('2026-12-17')!.length).toBe(1);
  });

  it('horasDoDia lista as horas cheias do funcionamento', () => {
    const horas = horasDoDia();
    expect(horas[0]).toBe('08:00');
    expect(horas[horas.length - 1]).toBe('19:00');
    expect(horas.length).toBe(12);
  });

  describe('visão de dia', () => {
    const resumo = (lista: Agendamento[], livreDesde = '08:00'): string[] =>
      linhaDoDia(lista, livreDesde).map(i => `${i.inicio}-${i.fim} ${i.agendamento?.id ?? 'livre'}`);

    it('mostra a semana inteira, mas anda de um em um dia', () => {
      expect(periodoVisivel('2026-12-16', 'dia')).toEqual(periodoVisivel('2026-12-16', 'semana'));
      expect(navegar('2026-12-31', 'dia', 1)).toBe('2027-01-01');
    });

    it('intercala os agendamentos com os horários livres', () => {
      expect(resumo([agendamento('b', '2026-12-16', '14:00', '15:00'), agendamento('a', '2026-12-16', '09:00', '10:00')]))
        .toEqual(['08:00-09:00 livre', '09:00-10:00 a', '10:00-14:00 livre', '14:00-15:00 b', '15:00-20:00 livre']);
    });

    it('sobrepostos contam como um período ocupado só, e intervalo curto não aparece', () => {
      expect(resumo([
        agendamento('a', '2026-12-16', '08:00', '12:00'),
        agendamento('b', '2026-12-16', '09:00', '10:00'),
        agendamento('c', '2026-12-16', '12:10', '20:00')
      ])).toEqual(['08:00-12:00 a', '09:00-10:00 b', '12:10-20:00 c']);
    });

    it('cancelado aparece, mas não ocupa o horário', () => {
      const cancelado: Agendamento = { ...agendamento('a', '2026-12-16', '09:00', '10:00'), status: 'CANCELADO' };
      expect(resumo([cancelado])).toEqual(['08:00-20:00 livre', '09:00-10:00 a']);
    });

    it('só oferece o que ainda não passou', () => {
      expect(resumo([], '18:30')).toEqual(['18:30-20:00 livre']);
      expect(resumo([], '20:00')).toEqual([]);
    });

    it('arredonda a hora atual para cima, de 5 em 5 minutos', () => {
      expect(proximoHorario(new Date(2026, 11, 16, 10, 21))).toBe('10:25');
      expect(proximoHorario(new Date(2026, 11, 16, 10, 56))).toBe('11:00');
    });
  });
});
