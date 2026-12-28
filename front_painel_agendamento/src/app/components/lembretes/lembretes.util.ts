import { Agendamento } from '../../models/agendamento.model';
import { Lembrete } from '../../models/lembrete.model';

/** Texto e link do lembrete por WhatsApp, sem Angular. */

const DDI_BRASIL = '55';

/** "14:00" -> "14h" | "14:30" -> "14h30" */
export function horaFalada(horario: string): string {
  const [horas, minutos] = horario.split(':');
  return `${Number(horas)}h${minutos === '00' ? '' : minutos}`;
}

/** ['a', 'b', 'c'] -> "a, b e c" */
export function juntar(itens: string[]): string {
  return itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;
}

/** "2026-12-27" -> "27/12" */
export function diaMes(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

/** "Olá, Maria! Lembrando do seu horário amanhã, 27/12, às 14h: Manicure e Escova. Podemos confirmar?" */
export function mensagemDoLembrete({ clienteNome, agendamentos }: Lembrete): string {
  const primeiroNome = clienteNome.trim().split(/\s+/)[0];
  const oQue = agendamentos.length === 1 ? 'do seu horário' : 'dos seus horários';
  const horarios = agendamentos.map(descreverHorario).join('; ');
  return `Olá, ${primeiroNome}! Lembrando ${oQue} amanhã, ${diaMes(agendamentos[0].data)}, ${horarios}. Podemos confirmar?`;
}

/** Link que abre a conversa, com o texto pronto se houver; null se o telefone não tiver DDD + número. */
export function linkDoWhatsApp(telefone: string | null, mensagem = ''): string | null {
  const digitos = (telefone ?? '').replace(/\D/g, '');
  return /^\d{10,11}$/.test(digitos)
    ? `https://wa.me/${DDI_BRASIL}${digitos}${mensagem && `?text=${encodeURIComponent(mensagem)}`}`
    : null;
}

function descreverHorario({ horarioInicio, procedimentos }: Agendamento): string {
  return `às ${horaFalada(horarioInicio)}: ${juntar(procedimentos.map(p => p.nome))}`;
}
