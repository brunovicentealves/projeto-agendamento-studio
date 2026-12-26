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
import { authGuard } from './guards/auth.guard';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'clientes', component: ClientesListaComponent, canActivate: [authGuard] },
  { path: 'cadastro-pessoa', component: CadastroPessoaComponent, canActivate: [authGuard] },
  { path: 'procedimentos', component: ProcedimentosListaComponent, canActivate: [authGuard] },
  { path: 'cadastro-procedimento', component: CadastroProcedimentoComponent, canActivate: [authGuard] },
  { path: 'agendamentos/novo', component: CadastroAgendamentoComponent, canActivate: [authGuard] },
  { path: 'agendamentos/calendario', component: CalendarioComponent, canActivate: [authGuard] },
  { path: 'agendamentos/lembretes', component: LembretesComponent, canActivate: [authGuard] },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }