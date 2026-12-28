import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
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
import { MascaraDirective } from './shared/mascara.directive';
import { DialogoDirective } from './shared/dialogo.directive';
import { MoedaPipe, DuracaoPipe } from './shared/formatadores.pipes';
import { PaginacaoComponent } from './shared/paginacao/paginacao.component';
import { GraficoBarrasDiarioComponent } from './components/shared/grafico-barras-diario/grafico-barras-diario.component';
import { NavbarComponent } from './components/shared/navbar/navbar.component';
import { PainelLayoutComponent } from './components/shared/painel-layout/painel-layout.component';
import { AuthInterceptor } from './interceptors/auth.interceptor';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    RegisterComponent,
    RecuperarSenhaComponent,
    RedefinirSenhaComponent,
    DashboardComponent,
    CadastroPessoaComponent,
    NavbarComponent,
    PainelLayoutComponent,
    GraficoBarrasDiarioComponent,
    ClientesListaComponent,
    MascaraDirective,
    DialogoDirective,
    ProcedimentosListaComponent,
    CadastroProcedimentoComponent,
    CadastroAgendamentoComponent,
    CalendarioComponent,
    LembretesComponent,
    PaginacaoComponent,
    MoedaPipe,
    DuracaoPipe
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }