import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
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

const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  {
    path: '',
    component: PainelLayoutComponent,
    canActivateChild: [authGuard],
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'clientes', component: ClientesListaComponent },
      { path: 'cadastro-pessoa', component: CadastroPessoaComponent },
      { path: 'procedimentos', component: ProcedimentosListaComponent },
      { path: 'cadastro-procedimento', component: CadastroProcedimentoComponent },
      { path: 'agendamentos/novo', component: CadastroAgendamentoComponent },
      { path: 'agendamentos/calendario', component: CalendarioComponent },
      { path: 'agendamentos/lembretes', component: LembretesComponent }
    ]
  },
  { path: '**', redirectTo: 'login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }