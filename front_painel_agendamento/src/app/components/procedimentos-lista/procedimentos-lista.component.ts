import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, of, startWith, switchMap } from 'rxjs';
import { ProcedimentoService } from '../../services/procedimento.service';
import { Procedimento } from '../../models/procedimento.model';

@Component({
  standalone: false,
  selector: 'app-procedimentos-lista',
  template: `
    <div class="container mt-4 mb-5">
      <div class="card border-0 shadow-sm p-4">
        <!-- Cabeçalho: título à esquerda, ações à direita (mesmo padrão de Clientes) -->
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-4">
          <h1 class="h2 mb-0 titulo-da-tela">Procedimentos</h1>
          <div class="d-flex gap-2">
            <a class="btn btn-outline-primary btn-sm d-none d-lg-inline-block" routerLink="/dashboard">
              <i class="bi bi-arrow-left me-1"></i> Voltar ao Dashboard
            </a>
            <a class="btn btn-primary btn-sm flex-grow-1 flex-lg-grow-0" routerLink="/cadastro-procedimento">
              <i class="bi bi-plus-circle me-1"></i> Novo Procedimento
            </a>
          </div>
        </div>

        <!-- Busca pelo nome -->
        <div class="row g-2 align-items-center mb-3">
          <div class="col-12 col-md-8 col-lg-9">
            <div class="input-group">
              <span class="input-group-text bg-light border-0"><i class="bi bi-search"></i></span>
              <input type="search" class="form-control bg-light border-0 shadow-none" [formControl]="busca"
                     placeholder="Buscar procedimento pelo nome" aria-label="Buscar procedimento">
            </div>
          </div>
          <div class="col-md-4 col-lg-3 d-none d-md-block">
            <div class="input-group">
              <span class="input-group-text bg-light border-0 small">Por página</span>
              <select class="form-select bg-light border-0 shadow-none"
                      (change)="alterarTamanho($any($event.target).value)" aria-label="Itens por página">
                <option *ngFor="let opcao of opcoesTamanho" [value]="opcao" [selected]="opcao === tamanho()">{{ opcao }}</option>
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
                <th>Procedimento</th>
                <th class="text-nowrap">Duração</th>
                <th class="text-end">Valor</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let procedimento of procedimentosDaPagina(); trackBy: porId">
                <td>
                  <div class="fw-semibold">{{ procedimento.nome }}</div>
                  <small *ngIf="procedimento.descricao" class="text-muted descricao">{{ procedimento.descricao }}</small>
                </td>
                <td class="text-nowrap"><i class="bi bi-clock me-1 text-muted"></i>{{ procedimento.duracaoMinutos | duracao }}</td>
                <td class="text-end text-nowrap fw-semibold">{{ procedimento.valor | moeda }}</td>
              </tr>
            </tbody>
          </table>

          <!-- No celular: lista, com o valor sempre inteiro -->
          <ul class="lista-celular d-md-none">
            <li *ngFor="let procedimento of procedimentosDaPagina(); trackBy: porId">
              <div class="flex-grow-1 text-break">
                <strong class="d-block">{{ procedimento.nome }}</strong>
                <span class="text-muted">{{ procedimento.duracaoMinutos | duracao }}</span>
                <small *ngIf="procedimento.descricao" class="text-muted descricao">{{ procedimento.descricao }}</small>
              </div>
              <strong class="text-nowrap">{{ procedimento.valor | moeda }}</strong>
            </li>
          </ul>
          <div *ngIf="!carregando() && procedimentos().length === 0" class="text-center text-muted py-4">
            <i class="bi bi-scissors fs-4 d-block mb-1" aria-hidden="true"></i>
            {{ termo() ? 'Nenhum procedimento encontrado para "' + termo() + '".' : 'Nenhum procedimento cadastrado ainda.' }}
          </div>
          <div *ngIf="carregando()" class="loading-overlay">
            <div class="spinner-border text-primary" role="status"><span class="visually-hidden">Carregando...</span></div>
          </div>
        </div>

        <app-paginacao
          [pagina]="pagina()"
          [tamanho]="tamanho()"
          [totalElementos]="procedimentos().length"
          rotulo="procedimento(s)"
          (paginaChange)="pagina.set($event)">
        </app-paginacao>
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

    /* Descrição longa fica em no máximo 2 linhas na tabela */
    .descricao {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      max-width: 520px;
    }
  `]
})
export class ProcedimentosListaComponent implements OnInit {
  private readonly procedimentoService = inject(ProcedimentoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly opcoesTamanho = [5, 10, 20, 50];
  readonly busca = new FormControl('', { nonNullable: true });

  /** Estado em signals: no Angular 22 (zoneless) a tela se atualiza sozinha. */
  readonly procedimentos = signal<Procedimento[]>([]);
  readonly termo = signal('');
  readonly pagina = signal(0);
  readonly tamanho = signal(10);
  readonly carregando = signal(false);
  readonly erro = signal('');

  /** A API devolve a lista filtrada; a paginação é feita aqui na tela. */
  readonly procedimentosDaPagina = computed(() => {
    const inicio = this.pagina() * this.tamanho();
    return this.procedimentos().slice(inicio, inicio + this.tamanho());
  });

  ngOnInit(): void {
    // Carrega todos ao abrir; depois busca 300ms após parar de digitar
    this.busca.valueChanges.pipe(
      startWith(''),
      map(valor => valor.trim()),
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(termo => {
        this.termo.set(termo);
        this.carregando.set(true);
        this.erro.set('');
        return this.procedimentoService.buscarPorNome(termo).pipe(
          catchError(() => {
            this.erro.set('Não foi possível carregar os procedimentos. Tente novamente.');
            return of(null);
          }),
          finalize(() => this.carregando.set(false))
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(resultado => {
      if (resultado) {
        this.procedimentos.set(resultado);
        this.pagina.set(0);
      }
    });
  }

  alterarTamanho(valor: string): void {
    this.tamanho.set(Number(valor));
    this.pagina.set(0);
  }

  porId(_: number, procedimento: Procedimento): string {
    return procedimento.id;
  }
}
