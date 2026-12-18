import { formatarEixo, topoDoEixo } from './eixo.util';

describe('topoDoEixo', () => {
  it('usa no mínimo 2, para a linha do meio cair num inteiro', () => {
    expect(topoDoEixo([])).toBe(2);
    expect(topoDoEixo([0, 0])).toBe(2);
    expect(topoDoEixo([1])).toBe(2);
  });

  it('arredonda para cima num valor redondo (2, 4, 10, 20, 40, 100...)', () => {
    expect(topoDoEixo([3])).toBe(4);
    expect(topoDoEixo([5, 7])).toBe(10);
    expect(topoDoEixo([10])).toBe(10);
    expect(topoDoEixo([11])).toBe(20);
    expect(topoDoEixo([38])).toBe(40);
    expect(topoDoEixo([41])).toBe(100);
  });
});

describe('formatarEixo', () => {
  it('escreve números curtos para caber no eixo', () => {
    expect(formatarEixo(0)).toBe('0');
    expect(formatarEixo(400)).toBe('400');
    expect(formatarEixo(2000)).toBe('2\u00a0mil');
    expect(formatarEixo(1500)).toBe('1,5\u00a0mil');
  });
});
