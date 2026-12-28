import { Agendamento } from '../../models/agendamento.model';
import { diaMes, horaFalada, juntar, linkDoWhatsApp, mensagemDoLembrete } from './lembretes.util';

describe('lembretes.util', () => {
  const agendamento = (horarioInicio: string, ...nomes: string[]): Agendamento => ({
    id: horarioInicio, clienteId: 'c1', clienteNome: 'Maria Silva',
    procedimentos: nomes.map(nome => ({ id: nome, nome, valor: 50, duracaoMinutos: 30 })),
    data: '2026-12-27', horarioInicio, horarioFim: '19:00', duracaoTotalMinutos: 30, valorTotal: 50,
    usuarioLogin: 'recepcao', status: 'AGENDADO', dataCriacao: ''
  });
  const lembrete = (...agendamentos: Agendamento[]) =>
    ({ clienteId: 'c1', clienteNome: ' Maria Silva', telefone: null, agendamentos });

  it('horaFalada mostra os minutos só quando existem', () => {
    expect(horaFalada('14:00')).toBe('14h');
    expect(horaFalada('08:30')).toBe('8h30');
  });

  it('juntar usa vírgula e "e" no último', () => {
    expect(juntar(['a'])).toBe('a');
    expect(juntar(['a', 'b'])).toBe('a e b');
    expect(juntar(['a', 'b', 'c'])).toBe('a, b e c');
  });

  it('diaMes mostra dia/mês', () => expect(diaMes('2026-12-27')).toBe('27/12'));

  it('mensagem com um horário traz primeiro nome, data, hora e procedimentos', () => {
    expect(mensagemDoLembrete(lembrete(agendamento('14:00', 'Manicure', 'Design de sobrancelha')))).toBe(
      'Olá, Maria! Lembrando do seu horário amanhã, 27/12, às 14h: Manicure e Design de sobrancelha. Podemos confirmar?');
  });

  it('mensagem com dois horários junta tudo em um texto só', () => {
    expect(mensagemDoLembrete(lembrete(agendamento('09:00', 'Escova'), agendamento('14:30', 'Manicure')))).toBe(
      'Olá, Maria! Lembrando dos seus horários amanhã, 27/12, às 9h: Escova; às 14h30: Manicure. Podemos confirmar?');
  });

  it('link leva o 55 e o texto codificado, inclusive acento, & e quebra de URL', () => {
    const texto = 'Olá! Pé & mão #1?';
    const link = linkDoWhatsApp('(51) 99553-5549', texto)!;
    expect(link.startsWith('https://wa.me/5551995535549?text=')).toBeTrue();
    expect(new URL(link).searchParams.get('text')).toBe(texto);
  });

  it('sem mensagem, só abre a conversa', () => {
    expect(linkDoWhatsApp('(51) 99553-5549')).toBe('https://wa.me/5551995535549');
  });

  it('sem telefone ou com telefone incompleto não há link', () => {
    expect(linkDoWhatsApp(null, 'x')).toBeNull();
    expect(linkDoWhatsApp('99553-5549', 'x')).toBeNull();
  });
});
