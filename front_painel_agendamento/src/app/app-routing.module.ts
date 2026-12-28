import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { RecuperarSenhaComponent } from './components/recuperar-senha/recuperar-senha.component';
import { RedefinirSenhaComponent } from './components/redefinir-senha/redefinir-senha.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { CadastroPessoaComponent } from './components/cadastro-pessoa/cadastro-pessoa.component';
import { ClientesListaComponent } from './components/clientes-lista/clientes-lista.component';
import { ProcedimentosListaComponent } from './components/procedimentos-lista/procedimentos-lista.component';
import { CadastroProcedimentoComponent } from './components/cadastro-procedimento/cadastro-procedimento.component';
import { CadastroAgendamentoComponent } from './components/cadastro-agendamento/cadastro-agendamento.component';
import { CalendarioComponent } from './components/calendario/calendario.component';
import { LembretesComponent } from './components/lembretes/lembretes.component';
import { PainelLayoutComponent } from './components/shared/painel-layout/painel-layout.component';
import { authGuard } from './guards/auth.guard';

/**
 * `title` é o nome na aba do navegador e na barra de cima do celular. Em `data`, para o celular:
 * `voltar` (rota da seta) e `semAbas` (a tela tem botão próprio embaixo, no lugar da navegação).
 */
const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent, title: 'Entrar' },
  { path: 'register', component: RegisterComponent, title: 'Criar conta' },
  { path: 'recuperar-senha', component: RecuperarSenhaComponent, title: 'Recuperar senha' },
  { path: 'redefinir-senha', component: RedefinirSenhaComponent, title: 'Nova senha' },
  {
    path: '',
    component: PainelLayoutComponent,
    canActivateChild: [authGuard],
    children: [
      { path: 'dashboard', component: DashboardComponent, title: 'Dashboard' },
      { path: 'clientes', component: ClientesListaComponent, title: 'Clientes' },
      { path: 'cadastro-pessoa', component: CadastroPessoaComponent, title: 'Novo cliente', data: { voltar: '/clientes' } },
      { path: 'procedimentos', component: ProcedimentosListaComponent, title: 'Procedimentos' },
      { path: 'cadastro-procedimento', component: CadastroProcedimentoComponent, title: 'Novo procedimento', data: { voltar: '/procedimentos' } },
      { path: 'agendamentos/novo', component: CadastroAgendamentoComponent, title: 'Novo agendamento', data: { voltar: '/agendamentos/calendario', semAbas: true } },
      { path: 'agendamentos/calendario', component: CalendarioComponent, title: 'Minha agenda' },
      { path: 'agendamentos/lembretes', component: LembretesComponent, title: 'Lembretes de amanhã' }
    ]
  },
  { path: '**', redirectTo: 'login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }