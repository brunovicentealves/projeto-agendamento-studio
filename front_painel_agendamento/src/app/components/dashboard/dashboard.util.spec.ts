import { nomeDoMes, opcoesDeMes, plural } from './dashboard.util';

describe('dashboard.util', () => {
  it('nomeDoMes escreve o mês por extenso', () => {
    expect(nomeDoMes('2026-12')).toBe('dezembro de 2026');
    expect(nomeDoMes('2027-01')).toBe('janeiro de 2027');
  });

  it('opcoesDeMes junta o mês exibido aos meses com dados, sem repetir, do mais recente ao mais antigo', () => {
    expect(opcoesDeMes(['2026-11', '2026-09'], '2026-12')).toEqual(['2026-12', '2026-11', '2026-09']);
    expect(opcoesDeMes(['2026-12', '2026-11'], '2026-12')).toEqual(['2026-12', '2026-11']);
    expect(opcoesDeMes([], null)).toEqual([]);
  });
});

describe('plural', () => {
  it('usa singular só para 1', () => {
    expect(plural(1, 'procedimento', 'procedimentos')).toBe('1 procedimento');
    expect(plural(0, 'procedimento', 'procedimentos')).toBe('0 procedimentos');
    expect(plural(3, 'procedimento', 'procedimentos')).toBe('3 procedimentos');
  });
});
