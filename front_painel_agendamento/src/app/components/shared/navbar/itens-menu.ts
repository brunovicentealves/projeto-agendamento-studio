export interface ItemMenu {
  rotulo: string;
  icone: string;
  rota: string;
  /** Começos de URL em que o item fica destacado. */
  areas: string[];
  /** Posição na barra de baixo do celular; sem ela, o item fica em "Mais". */
  aba?: number;
  /** Nome na barra de baixo, quando o do menu não cabe. */
  rotuloDaAba?: string;
  /** Destaca o item na barra de baixo. */
  principal?: boolean;
}

/** Itens do menu, na ordem em que aparecem: primeiro o uso do dia a dia, depois os cadastros. Tela nova no menu entra só aqui. */
export const ITENS_MENU: readonly ItemMenu[] = [
  { rotulo: 'Minha agenda', icone: 'bi-calendar-week-fill', rota: '/agendamentos/calendario', areas: ['/agendamentos/calendario'], aba: 1, rotuloDaAba: 'Agenda' },
  { rotulo: 'Agendar', icone: 'bi-calendar-plus-fill', rota: '/agendamentos/novo', areas: ['/agendamentos/novo'], aba: 3, principal: true },
  { rotulo: 'Lembretes', icone: 'bi-whatsapp', rota: '/agendamentos/lembretes', areas: ['/agendamentos/lembretes'], aba: 4 },
  { rotulo: 'Clientes', icone: 'bi-people-fill', rota: '/clientes', areas: ['/clientes', '/cadastro-pessoa'], aba: 2 },
  { rotulo: 'Procedimentos', icone: 'bi-scissors', rota: '/procedimentos', areas: ['/procedimentos', '/cadastro-procedimento'] }
];

/** Itens da seção "Relatórios" do menu lateral. */
export const ITENS_RELATORIOS: readonly ItemMenu[] = [
  { rotulo: 'Dashboard', icone: 'bi-bar-chart-fill', rota: '/dashboard', areas: ['/dashboard'] }
];

const TODOS = [...ITENS_MENU, ...ITENS_RELATORIOS];

/** Barra de baixo do celular. */
export const ABAS_DO_CELULAR: readonly ItemMenu[] = TODOS
  .filter(item => item.aba !== undefined)
  .sort((a, b) => a.aba! - b.aba!);

/** O que não cabe na barra de baixo e abre em "Mais". */
export const ITENS_EM_MAIS: readonly ItemMenu[] = TODOS.filter(item => item.aba === undefined);
