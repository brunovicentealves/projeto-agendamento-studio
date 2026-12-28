export interface ItemMenu {
  rotulo: string;
  icone: string;
  rota: string;
  /** Começos de URL em que o item fica destacado. */
  areas: string[];
}

/** Itens do menu, na ordem em que aparecem: primeiro o uso do dia a dia, depois os cadastros. Tela nova no menu entra só aqui. */
export const ITENS_MENU: readonly ItemMenu[] = [
  { rotulo: 'Minha agenda', icone: 'bi-calendar-week-fill', rota: '/agendamentos/calendario', areas: ['/agendamentos/calendario'] },
  { rotulo: 'Agendar', icone: 'bi-calendar-plus-fill', rota: '/agendamentos/novo', areas: ['/agendamentos/novo'] },
  { rotulo: 'Lembretes', icone: 'bi-whatsapp', rota: '/agendamentos/lembretes', areas: ['/agendamentos/lembretes'] },
  { rotulo: 'Clientes', icone: 'bi-people-fill', rota: '/clientes', areas: ['/clientes', '/cadastro-pessoa'] },
  { rotulo: 'Procedimentos', icone: 'bi-scissors', rota: '/procedimentos', areas: ['/procedimentos', '/cadastro-procedimento'] }
];

/** Itens da seção "Relatórios" do menu lateral. */
export const ITENS_RELATORIOS: readonly ItemMenu[] = [
  { rotulo: 'Dashboard', icone: 'bi-bar-chart-fill', rota: '/dashboard', areas: ['/dashboard'] }
];
