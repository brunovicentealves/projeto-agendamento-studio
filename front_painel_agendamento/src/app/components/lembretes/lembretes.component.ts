import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap } from 'rxjs';
import { Lembrete } from '../../models/lembrete.model';
import { LembreteService } from '../../services/lembrete.service';
import { dataIso } from '../cadastro-agendamento/agendamento.validators';
import { somarDias } from '../calendario/calendario.util';
import { diaMes, juntar, linkDoWhatsApp, mensagemDoLembrete } from './lembretes.util';

interface ItemDaLista {
  lembrete: Lembrete;
  mensagem: string;
  /** null quando não há telefone válido. */
  link: string | null;
}

/**
 * "Lembretes de amanhã": clientes com horário no dia seguinte (todo o salão, sem os cancelados).
 * O botão abre o WhatsApp com a mensagem pronta; quem envia é a pessoa, lá no WhatsApp.
 */
@Component({
  standalone: false,
  selector: 'app-lembretes',
  template: `
    <app-navbar></app-navbar>

    <div class="container mt-4 mb-5">
      <div class="card border-0 shadow-sm p-3 p-md-4">
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-4">
          <div>
            <h2 class="mb-0">Lembretes de amanhã</h2>
            <span class="text-muted" id="resumo-lembretes">{{ resumo() }}</span>
          </div>
          <button type="button" id="botao-atualizar" class="btn btn-outline-primary" [disabled]="carregando()" (click)="recarregar()">
            <i class="bi bi-arrow-clockwise me-1"></i> Atualizar
          </button>
        </div>

        <div *ngIf="erro()" class="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{{ erro() }}</span>
          <button type="button" class="btn btn-outline-danger btn-sm" (click)="recarregar()">Tentar de novo</button>
        </div>
        <div *ngIf="carregando()" class="text-muted small mb-2">
          <span class="spinner-border spinner-border-sm me-1"></span> Carregando lembretes...
        </div>
        <div *ngIf="vazio()" class="alert alert-light border text-center mb-0">
          Nenhuma cliente com horário marcado para amanhã.
        </div>

        <ul *ngIf="itens().length > 0" class="list-group" [class.opacity-50]="carregando()">
          <li *ngFor="let item of itens(); trackBy: porCliente"
              class="list-group-item d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 py-3">
            <div>
              <div class="fw-semibold">
                {{ item.lembrete.clienteNome }}
                <small class="text-muted fw-normal ms-1 text-nowrap">{{ item.lembrete.telefone }}</small>
              </div>
              <div *ngFor="let agendamento of item.lembrete.agendamentos">
                <strong>{{ agendamento.horarioInicio }}</strong> {{ nomesDosProcedimentos(agendamento.procedimentos) }}
              </div>
              <small class="text-muted d-block mt-1 lembrete-mensagem">{{ item.mensagem }}</small>
            </div>

            <div class="text-md-end flex-shrink-0">
              <a *ngIf="item.link; else semTelefone" class="btn botao-whatsapp" [href]="item.link"
                 target="_blank" rel="noopener noreferrer" (click)="marcarAberto(item.lembrete.clienteId)">
                <i class="bi bi-whatsapp me-1"></i> {{ abertos().has(item.lembrete.clienteId) ? 'Abrir de novo' : 'Enviar no WhatsApp' }}
              </a>
              <ng-template #semTelefone>
                <span class="text-danger small lembrete-sem-telefone">Sem telefone válido no cadastro</span>
              </ng-template>
              <small *ngIf="abertos().has(item.lembrete.clienteId)" class="text-muted d-block mt-1 lembrete-aberto">
                <i class="bi bi-check2 me-1"></i> WhatsApp já aberto
              </small>
            </div>
          </li>
        </ul>
      </div>
    </div>
  `,
  styles: [`
    .botao-whatsapp,
    .botao-whatsapp:hover {
      background-color: #128045;
      color: #fff;
    }

    .botao-whatsapp:hover { filter: brightness(0.9); }

    @media (max-width: 767.98px) {
      .botao-whatsapp { width: 100%; }
    }
  `]
})
export class LembretesComponent implements OnInit {
  private readonly service = inject(LembreteService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly buscas = new Subject<string>();

  readonly amanha = signal('');
  readonly lembretes = signal<Lembrete[]>([]);
  readonly carregando = signal(false);
  readonly erro = signal('');
  /** Clientes cujo WhatsApp já foi aberto nesta visita à tela (o envio em si acontece fora do sistema). */
  readonly abertos = signal<ReadonlySet<string>>(new Set());

  readonly itens = computed<ItemDaLista[]>(() => this.lembretes().map(lembrete => {
    const mensagem = mensagemDoLembrete(lembrete);
    return { lembrete, mensagem, link: linkDoWhatsApp(lembrete.telefone, mensagem) };
  }));
  readonly vazio = computed(() => !this.carregando() && !this.erro() && this.lembretes().length === 0);
  readonly resumo = computed(() => {
    const total = this.lembretes().length;
    const contagem = total === 0 ? '' : ` · ${total} ${total === 1 ? 'cliente' : 'clientes'}`;
    return `${diaMes(this.amanha())}${contagem}`;
  });

  ngOnInit(): void {
    this.buscas.pipe(
      switchMap(data => this.service.lembretesDoDia(data).pipe(
        catchError((erro: HttpErrorResponse) => {
          this.erro.set(mensagemDeErroDosLembretes(erro));
          return of([] as Lembrete[]);
        })
      )),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(lembretes => {
      this.lembretes.set(lembretes);
      this.carregando.set(false);
    });

    this.recarregar();
  }

  /** Recalcula "amanhã" a cada busca: a tela pode ter ficado aberta de um dia para o outro. */
  recarregar(): void {
    const amanha = somarDias(dataIso(new Date()), 1);
    if (amanha !== this.amanha()) {
      this.amanha.set(amanha);
      this.lembretes.set([]);
      this.abertos.set(new Set());
    }
    this.carregando.set(true);
    this.erro.set('');
    this.buscas.next(amanha);
  }

  marcarAberto(clienteId: string): void {
    this.abertos.update(atuais => new Set(atuais).add(clienteId));
  }

  nomesDosProcedimentos(procedimentos: { nome: string }[]): string {
    return juntar(procedimentos.map(p => p.nome));
  }

  porCliente(_: number, item: ItemDaLista): string {
    return item.lembrete.clienteId;
  }
}

/** Mensagem para o usuário quando a lista não carrega. */
export function mensagemDeErroDosLembretes(erro: HttpErrorResponse): string {
  return erro.status === 0
    ? 'Não foi possível falar com o servidor. Verifique a conexão e tente novamente.'
    : erro.error?.mensagem || 'Não foi possível carregar os lembretes. Tente novamente.';
}
