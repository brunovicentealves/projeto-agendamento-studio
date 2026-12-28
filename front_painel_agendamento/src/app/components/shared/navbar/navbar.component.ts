import { Component, Signal, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { Observable, filter, map } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { AuthResponse } from '../../../models/auth.model';
import { ABAS_DO_CELULAR, ITENS_EM_MAIS, ITENS_MENU, ITENS_RELATORIOS, ItemMenu } from './itens-menu';

/**
 * Navegação do painel.
 * No computador (a partir de 992px) é um menu lateral, que pode ser recolhido para mostrar só os ícones.
 * No celular e no tablet é uma barra fixa embaixo, perto do dedo; o que não cabe nela abre em "Mais".
 */
@Component({
  standalone: false,
  selector: 'app-navbar',
  template: `
    <header class="barra bg-primary text-white">
      <button class="botao-barra d-none d-lg-grid" type="button"
              aria-controls="painelMenu" [attr.aria-expanded]="!recolhido"
              [attr.aria-label]="recolhido ? 'Expandir menu' : 'Recolher menu'"
              (click)="alternarRecolhido()">
        <i class="bi bi-list" aria-hidden="true"></i>
      </button>
      <a class="marca d-none d-lg-block" routerLink="/dashboard">SalãoNaMão</a>

      <a *ngIf="tela().voltar as voltar" class="botao-barra d-lg-none" [routerLink]="voltar" aria-label="Voltar">
        <i class="bi bi-arrow-left" aria-hidden="true"></i>
      </a>
      <!-- o h1 de cada tela já diz isto ao leitor de tela -->
      <span class="titulo d-lg-none" aria-hidden="true">{{ tela().titulo }}</span>
    </header>

    <nav class="menu" id="painelMenu" aria-label="Menu principal" [class.recolhido]="recolhido">
      <div class="usuario" *ngIf="user$ | async as user">
        <div class="avatar" aria-hidden="true">{{ user.username.charAt(0).toUpperCase() }}</div>
        <strong class="rotulo text-break">{{ user.username }}</strong>
      </div>

      <ng-container *ngFor="let item of itens"
                    [ngTemplateOutlet]="link" [ngTemplateOutletContext]="{ $implicit: item }"></ng-container>

      <div class="secao"><span class="rotulo">Relatórios</span></div>
      <ng-container *ngFor="let item of relatorios"
                    [ngTemplateOutlet]="link" [ngTemplateOutletContext]="{ $implicit: item }"></ng-container>

      <div class="secao"></div>
      <button class="item sair" type="button" aria-label="Sair" [title]="recolhido ? 'Sair' : ''" (click)="logout()">
        <i class="bi bi-box-arrow-right" aria-hidden="true"></i> <span class="rotulo">Sair</span>
      </button>
    </nav>

    <nav *ngIf="!tela().semAbas" class="abas" aria-label="Navegação">
      <a *ngFor="let item of abas" class="aba" [routerLink]="item.rota" [class.active]="ativo(item)" [class.aba-principal]="item.principal"
         [attr.aria-current]="ativo(item) ? 'page' : null">
        <i class="bi {{ item.icone }}" aria-hidden="true"></i> {{ item.rotuloDaAba ?? item.rotulo }}
      </a>
      <button class="aba" type="button" aria-haspopup="dialog" [class.active]="emMais()" (click)="maisAberto = true">
        <i class="bi bi-three-dots" aria-hidden="true"></i> Mais
      </button>
    </nav>

    <div *ngIf="maisAberto" class="mais">
      <div class="modal-backdrop show" (click)="fecharMais()"></div>
      <div class="folha" appDialogo aria-label="Mais opções" (fecharDialogo)="fecharMais()">
        <div class="topo">
          <strong class="text-break">{{ (user$ | async)?.username }}</strong>
          <button type="button" class="btn-close" aria-label="Fechar" (click)="fecharMais()"></button>
        </div>
        <a *ngFor="let item of emMaisItens" class="opcao" [routerLink]="item.rota" [class.active]="ativo(item)"
           [attr.aria-current]="ativo(item) ? 'page' : null" (click)="fecharMais()">
          <i class="bi {{ item.icone }}" aria-hidden="true"></i> {{ item.rotulo }}
        </a>
        <button type="button" class="opcao sair-celular" (click)="logout()">
          <i class="bi bi-box-arrow-right" aria-hidden="true"></i> Sair
        </button>
      </div>
    </div>

    <ng-template #link let-item>
      <a class="item" [routerLink]="item.rota" [class.active]="ativo(item)"
         [attr.aria-current]="ativo(item) ? 'page' : null" [attr.aria-label]="item.rotulo"
         [title]="recolhido ? item.rotulo : ''">
        <i class="bi {{ item.icone }}" aria-hidden="true"></i> <span class="rotulo">{{ item.rotulo }}</span>
      </a>
    </ng-template>
  `,
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {
  readonly user$: Observable<AuthResponse | null>;
  readonly itens = ITENS_MENU;
  readonly relatorios = ITENS_RELATORIOS;
  readonly abas = ABAS_DO_CELULAR;
  readonly emMaisItens = ITENS_EM_MAIS;

  /** Folha "Mais" aberta (celular e tablet). */
  maisAberto = false;
  /** Menu lateral só com os ícones (computador). */
  recolhido = false;

  /** O menu continua na tela ao navegar, então precisa ser avisado de cada troca de rota. */
  private readonly url: Signal<string>;
  /** O que a rota atual pede da barra do celular (ver app-routing.module.ts). */
  readonly tela = computed<TelaAtual>(() => {
    this.url();
    return telaDaRota(this.router.routerState.snapshot.root);
  });

  constructor(private auth: AuthService, private router: Router) {
    this.user$ = this.auth.getCurrentUser();
    this.url = toSignal(
      this.router.events.pipe(
        filter(evento => evento instanceof NavigationEnd),
        map(evento => evento.urlAfterRedirects)
      ),
      { initialValue: this.router.url }
    );
  }

  ativo(item: ItemMenu): boolean {
    return item.areas.some(area => this.url().startsWith(area));
  }

  /** A tela atual é uma das que ficam em "Mais". */
  emMais(): boolean {
    return this.emMaisItens.some(item => this.ativo(item));
  }

  fecharMais(): void {
    this.maisAberto = false;
  }

  alternarRecolhido(): void {
    this.recolhido = !this.recolhido;
  }

  logout(): void {
    this.fecharMais();
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}

interface TelaAtual {
  titulo: string;
  /** Rota da seta de voltar; sem ela, a seta não aparece. */
  voltar?: string;
  /** Telas com botão próprio embaixo escondem a barra de navegação. */
  semAbas?: boolean;
}

function telaDaRota(raiz: ActivatedRouteSnapshot): TelaAtual {
  let rota = raiz;
  while (rota.firstChild) {
    rota = rota.firstChild;
  }
  return { titulo: rota.title ?? 'SalãoNaMão', voltar: rota.data['voltar'], semAbas: rota.data['semAbas'] };
}
