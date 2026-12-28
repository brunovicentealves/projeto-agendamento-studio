import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { BehaviorSubject, catchError, debounceTime, distinctUntilChanged, finalize, map, of, switchMap } from 'rxjs';
import { PessoaService } from '../../services/pessoa.service';
import { Pessoa } from '../../models/pessoa.model';
import { linkDoWhatsApp } from '../lembretes/lembretes.util';
import { PageResponse } from '../../models/page-response.model';

interface FiltroBusca {
  termo: string;
  pagina: number;
  tamanho: number;
}

@Component({
  standalone: false,
  selector: 'app-clientes-lista',
  template: `
    <div class="container mt-4 mb-5">
      <div class="card border-0 shadow-sm p-4">
        <!-- Cabeçalho: título à esquerda, ações à direita (mesmo padrão do cadastro) -->
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-4">
          <h1 class="h2 mb-0 titulo-da-tela">Clientes</h1>
          <div class="d-flex gap-2">
            <a class="btn btn-outline-primary btn-sm d-none d-lg-inline-block" routerLink="/dashboard">
              <i class="bi bi-arrow-left me-1"></i> Voltar ao Dashboard
            </a>
            <a class="btn btn-primary btn-sm flex-grow-1 flex-lg-grow-0" routerLink="/cadastro-pessoa">
              <i class="bi bi-person-plus me-1"></i> Novo Cliente
            </a>
          </div>
        </div>

        <!-- Filtro dinâmico -->
        <div class="row g-2 align-items-center mb-3">
          <div class="col-12 col-md-8 col-lg-9">
            <div class="input-group">
              <span class="input-group-text bg-light border-0"><i class="bi bi-search"></i></span>
              <input type="search" class="form-control bg-light border-0 shadow-none" [formControl]="busca"
                     placeholder="Buscar por nome, e-mail, CPF, telefone ou cidade" aria-label="Buscar clientes">
            </div>
          </div>
          <div class="col-md-4 col-lg-3 d-none d-md-block">
            <div class="input-group">
              <span class="input-group-text bg-light border-0 small">Por página</span>
              <select class="form-select bg-light border-0 shadow-none"
                      (change)="alterarTamanho($any($event.target).value)" aria-label="Itens por página">
                <option *ngFor="let opcao of opcoesTamanho" [value]="opcao" [selected]="opcao === filtro().tamanho">{{ opcao }}</option>
              </select>
            </div>
          </div>
        </div>

        <div *ngIf="erro()" class="alert alert-danger text-center small border-0 py-2">{{ erro() }}</div>

        <!-- Tabela -->
        <div class="position-relative">
          <table class="table table-hover align-middle mb-0 d-none d-md-table">
            <thead class="table-light">
              <tr>
                <th>Nome</th>
                <th>CPF</th>
                <th>E-mail</th>
                <th class="d-none d-lg-table-cell">Telefone</th>
                <th class="d-none d-lg-table-cell">Cidade/UF</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let cliente of pagina()?.conteudo; trackBy: porId">
                <td>
                  <div class="fw-semibold">{{ cliente.nome }}</div>
                </td>
                <td class="text-nowrap">{{ cliente.cpf }}</td>
                <td>{{ cliente.email }}</td>
                <td class="d-none d-lg-table-cell text-nowrap">{{ cliente.telefone }}</td>
                <td class="d-none d-lg-table-cell">{{ cliente.endereco?.cidade }}/{{ cliente.endereco?.estado }}</td>
              </tr>
            </tbody>
          </table>

          <!-- No celular: lista, com ligar e WhatsApp à mão -->
          <ul class="lista-celular d-md-none">
            <li *ngFor="let cliente of pagina()?.conteudo; trackBy: porId">
              <div class="flex-grow-1 text-break">
                <strong class="d-block">{{ cliente.nome }}</strong>
                <span class="text-muted">{{ cliente.telefone }}</span>
              </div>
              <ng-container *ngIf="linkDoWhatsApp(cliente.telefone) as whatsapp">
                <a class="botao-icone" [href]="'tel:' + cliente.telefone" [attr.aria-label]="'Ligar para ' + cliente.nome">
                  <i class="bi bi-telephone-fill" aria-hidden="true"></i>
                </a>
                <a class="botao-icone botao-icone-whatsapp" [href]="whatsapp" target="_blank" rel="noopener noreferrer"
                   [attr.aria-label]="'WhatsApp de ' + cliente.nome">
                  <i class="bi bi-whatsapp" aria-hidden="true"></i>
                </a>
              </ng-container>
            </li>
          </ul>
          <div *ngIf="!carregando() && pagina()?.conteudo?.length === 0" class="text-center text-muted py-4">
            <i class="bi bi-people fs-4 d-block mb-1" aria-hidden="true"></i>
            {{ filtro().termo ? 'Nenhum cliente encontrado para "' + filtro().termo + '".' : 'Nenhum cliente cadastrado ainda.' }}
          </div>
          <div *ngIf="carregando()" class="loading-overlay">
            <div class="spinner-border text-primary" role="status"><span class="visually-hidden">Carregando...</span></div>
          </div>
        </div>

        <!-- Rodapé: resumo à esquerda, paginação à direita -->
        <div *ngIf="pagina() as pag"
             [class.d-none]="pag.totalElementos === 0"
             class="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 mt-3">
          <small class="text-muted">
            Mostrando {{ inicioIntervalo() }}–{{ fimIntervalo() }} de {{ pag.totalElementos }} cliente(s)
          </small>
          <nav aria-label="Paginação de clientes">
            <ul class="pagination pagination-sm mb-0">
              <li class="page-item" [class.disabled]="pag.pagina === 0">
                <button class="page-link" (click)="irPara(pag.pagina - 1)" aria-label="Anterior">
                  <i class="bi bi-chevron-left"></i>
                </button>
              </li>
              <li *ngFor="let numero of paginasVisiveis()" class="page-item" [class.active]="numero === pag.pagina">
                <button class="page-link" (click)="irPara(numero)">{{ numero + 1 }}</button>
              </li>
              <li class="page-item" [class.disabled]="pag.pagina >= pag.totalPaginas - 1">
                <button class="page-link" (click)="irPara(pag.pagina + 1)" aria-label="Próxima">
                  <i class="bi bi-chevron-right"></i>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .loading-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.6);
    }

    .page-link {
      color: var(--marca);
    }

    .page-item.active .page-link {
      background-color: var(--marca);
      border-color: var(--marca);
      color: #fff;
    }
  `]
})
export class ClientesListaComponent implements OnInit {
  private readonly pessoaService = inject(PessoaService);
  private readonly destroyRef = inject(DestroyRef);

  private static readonly MAX_BOTOES_PAGINA = 5;

  readonly linkDoWhatsApp = linkDoWhatsApp;
  readonly opcoesTamanho = [5, 10, 20, 50];
  readonly busca = new FormControl('', { nonNullable: true });

  /** Estado da tela em signals: no Angular 22 (zoneless) a tela se atualiza sozinha quando eles mudam. */
  readonly filtro = signal<FiltroBusca>({ termo: '', pagina: 0, tamanho: 10 });
  readonly pagina = signal<PageResponse<Pessoa> | undefined>(undefined);
  readonly carregando = signal(false);
  readonly erro = signal('');

  readonly paginasVisiveis = computed(() => {
    const atual = this.pagina();
    if (!atual) {
      return [];
    }
    const max = ClientesListaComponent.MAX_BOTOES_PAGINA;
    const inicio = Math.max(0, Math.min(atual.pagina - Math.floor(max / 2), atual.totalPaginas - max));
    const fim = Math.min(atual.totalPaginas, inicio + max);
    return Array.from({ length: fim - inicio }, (_, i) => inicio + i);
  });

  readonly inicioIntervalo = computed(() => {
    const atual = this.pagina();
    return atual ? atual.pagina * atual.tamanho + 1 : 0;
  });

  readonly fimIntervalo = computed(() => {
    const atual = this.pagina();
    return atual ? this.inicioIntervalo() + atual.conteudo.length - 1 : 0;
  });

  private readonly filtro$ = new BehaviorSubject<FiltroBusca>(this.filtro());

  ngOnInit(): void {
    // Filtra enquanto digita: espera 300ms parado e volta para a primeira página
    this.busca.valueChanges.pipe(
      map(valor => valor.trim()),
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(termo => this.atualizarFiltro({ termo, pagina: 0 }));

    // A primeira emissão já carrega a página 1; switchMap cancela buscas antigas
    this.filtro$.pipe(
      switchMap(filtro => {
        this.carregando.set(true);
        this.erro.set('');
        return this.pessoaService.buscarPessoas(filtro.termo, filtro.pagina, filtro.tamanho).pipe(
          catchError(() => {
            this.erro.set('Não foi possível carregar os clientes. Tente novamente.');
            return of(undefined);
          }),
          finalize(() => this.carregando.set(false))
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(resultado => {
      if (resultado) {
        this.pagina.set(resultado);
      }
    });
  }

  irPara(numero: number): void {
    const atual = this.pagina();
    if (!atual || numero < 0 || numero >= atual.totalPaginas || numero === atual.pagina) {
      return;
    }
    this.atualizarFiltro({ pagina: numero });
  }

  alterarTamanho(valor: string): void {
    this.atualizarFiltro({ tamanho: Number(valor), pagina: 0 });
  }

  porId(_: number, cliente: Pessoa): string {
    return cliente.id;
  }

  private atualizarFiltro(mudanca: Partial<FiltroBusca>): void {
    this.filtro.update(atual => ({ ...atual, ...mudanca }));
    this.filtro$.next(this.filtro());
  }
}
