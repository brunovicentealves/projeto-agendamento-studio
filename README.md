# SalãoNaMão — Gerenciamento de Studio de Salão de Beleza

O **SalãoNaMão** é um sistema para gerenciar um studio de salão de beleza. O dono do salão entra no painel e pode cadastrar e consultar clientes. A ideia é que o sistema cresça para cuidar também dos agendamentos do salão.

O projeto é dividido em três aplicações, que sobem juntas com Docker Compose:

| Aplicação | Tecnologia | Porta | O que faz |
|---|---|---|---|
| `front_painel_agendamento` | Angular 22 + Bootstrap | 4200 | Painel do salão: login, cadastro de usuário, dashboard e cadastro de pessoas |
| `backend_autenticacao` | Java 21 + Spring Boot 3 + JWT + PostgreSQL | 8080 | Login, cadastro de usuários e geração de token |
| `backend_cadastro` | Java 21 + Spring Boot 3 + MongoDB | 8081 | Clientes e procedimentos estéticos; só responde com token JWT válido |
| `backend_agendamento` | Java 21 + Spring Boot 3 + MongoDB | 8082 | Agendamentos: cliente + procedimentos em data e horário; só responde com token JWT válido |
| `mongodb` | MongoDB | 27017 (só neste PC) | Banco do cadastro (clientes e procedimentos) e dos agendamentos |
| `postgres-auth` | PostgreSQL 16 | 5432 (só neste PC) | Banco dos usuários de login |

---

## Pré-requisitos

Para subir com Docker (forma recomendada):

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado e **aberto**
- [Git](https://git-scm.com/) para baixar o projeto

Só se for rodar o front fora do Docker:

- Node.js 22.22+ ou 24.15+ (exigência do Angular 22)

Só se for rodar os backends fora do Docker:

- Java 21 e Maven 3.9+

---

## Passo a passo para subir o projeto

### 1. Baixe o projeto

```bash
git clone https://github.com/brunovicentealves/projeto-agendamento-studio.git
cd projeto-agendamento-studio
```

### 2. Abra o Docker Desktop

Espere o Docker Desktop mostrar que está rodando (*Engine running*). Sem ele aberto, os comandos `docker` falham.

### 3. Suba todos os serviços

**No Windows**, dê dois cliques no arquivo **`subir-docker.bat`** (ou rode no terminal):

```bat
subir-docker.bat
```

O script:
1. derruba os containers antigos (`docker compose down --remove-orphans`);
2. compila e sobe tudo de novo (`docker compose up --build -d`);
3. mostra o status dos containers e os endereços de acesso.

**No Linux/macOS** (ou se preferir rodar na mão):

```bash
docker compose down --remove-orphans
docker compose up --build -d
```

> A primeira vez demora alguns minutos, porque o Docker baixa as imagens e as dependências do Maven e do npm. Nas próximas vezes é bem mais rápido.

### 4. Confira se tudo subiu

```bash
docker compose ps
```

Os seis serviços (`frontend`, `backend-auth`, `backend-cadastro`, `backend-agendamento`, `mongodb` e `postgres-auth`) devem aparecer com status `running`/`Up`.

### 5. Acesse o sistema

| O quê | Endereço |
|---|---|
| Painel do salão | http://localhost:4200 |
| Swagger da API de autenticação | http://localhost:8080/swagger-ui.html |
| Swagger da API de cadastro | http://localhost:8081/swagger-ui.html |
| Swagger da API de agendamento | http://localhost:8082/swagger-ui.html |

**Para abrir no celular:** com o celular na mesma rede Wi-Fi, acesse `http://<IP do computador>:4200` (no Windows, o comando `ipconfig` mostra o IP em "Endereço IPv4"). Se não abrir, libere a porta 4200 no Firewall do Windows. O nginx do front repassa as chamadas de `/api` para os três backends, então só essa porta é necessária.

### 6. Faça login

A API de autenticação já sobe com dois usuários de teste:

| Usuário | Senha | Perfil |
|---|---|---|
| `admin` | `admin123` | Administrador |
| `user` | `user123` | Usuário comum |

O login é feito pelo **nome de usuário**, não pelo e-mail. Você também pode criar uma conta nova em **Cadastre-se**.

> Os usuários de login ficam no **PostgreSQL** (tabela criada pelo Flyway) e os clientes, procedimentos e agendamentos no **MongoDB**. Os dois guardam os dados em volumes do Docker, então nada se perde ao reiniciar. Os usuários de teste são criados só na primeira subida.

### 7. Para desligar tudo

```bash
docker compose down
```

Use `docker compose down -v` só se quiser **apagar também os dados do MongoDB e do PostgreSQL** (clientes, procedimentos, agendamentos e usuários).

---

## Segurança entre os serviços (JWT)

1. O front faz login no `backend_autenticacao` (`POST /api/auth/login`) e recebe:
   - o **access token** (JWT, vale **15 minutos**) no corpo da resposta;
   - o **refresh token** (vale **1 dia**) num cookie `HttpOnly`, que o JavaScript não consegue ler.
2. O front envia o access token em todas as chamadas no header `Authorization: Bearer <token>`.
3. O cadastro e o agendamento conferem a assinatura, a validade e o tipo do token (`type=access`) com a **mesma chave secreta** (`JWT_SECRET`). Sem token, ou com token inválido/expirado, a resposta é **401**.
4. Quando uma API responde 401, o front chama `POST /api/auth/refresh` sozinho, recebe um access token novo e repete a chamada. Cada renovação **troca** o refresh token (o antigo deixa de valer). Se alguém tentar usar um refresh token já trocado, todas as sessões do usuário são encerradas.
5. O botão **Sair** chama `POST /api/auth/logout`, que revoga o refresh token.

### Segredos no arquivo `.env`

A chave do JWT e o usuário e a senha dos bancos **não ficam no repositório**. Eles vêm do arquivo `.env` na raiz do projeto, que está no `.gitignore`:

| Variável | Para que serve |
|---|---|
| `JWT_SECRET` | Chave (base64, pelo menos 32 bytes) que assina e confere os tokens nos três backends |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` | Usuário e senha do PostgreSQL do login |
| `MONGO_USER` / `MONGO_PASSWORD` | Usuário e senha do MongoDB do cadastro e dos agendamentos |

- O `subir-docker.ps1` cria o `.env` (ou completa o que faltar) com valores aleatórios.
- O PostgreSQL e o MongoDB só usam a senha do `.env` **quando o volume é criado**. Por isso, a cada subida o script deixa a senha dentro dos bancos igual à do `.env` (vale para bancos antigos com `auth123`/`admin123`), e os dados ficam. A troca automática do MongoDB só funciona a partir da senha antiga `admin123`; se mudar a senha do Mongo à mão no `.env` depois, troque também dentro do banco.
- Para rodar um backend fora do Docker (IntelliJ), coloque nas variáveis de ambiente da configuração de execução: `JWT_SECRET`, e `SPRING_DATASOURCE_USERNAME`/`SPRING_DATASOURCE_PASSWORD` (auth) ou `SPRING_DATA_MONGODB_URI` (cadastro e agendamento), com os valores do `.env`.

### Recuperação de senha por e-mail

Em **Esqueci minha senha**, a pessoa digita o e-mail do cadastro e recebe o nome de usuário e um link para criar a nova senha. O link vale **30 minutos**, só funciona **uma vez**, e trocar a senha encerra as sessões abertas. A tela mostra a mesma mensagem para e-mail cadastrado ou não, para ninguém descobrir quem tem conta. Cada usuário recebe no máximo um e-mail por minuto.

Para ligar o envio, coloque a conta de e-mail no `.env` e rode o `subir-docker.bat` de novo:

| Variável | Para que serve | Padrão |
|---|---|---|
| `MAIL_USERNAME` / `MAIL_PASSWORD` | Conta que envia. No Gmail, use uma [senha de app](https://myaccount.google.com/apppasswords) (sem os espaços), não a senha normal | vazio (recuperação desligada) |
| `MAIL_HOST` / `MAIL_PORT` | Servidor SMTP, se não for o Gmail | `smtp.gmail.com` / `587` |
| `MAIL_FROM` | Remetente, se for diferente do usuário da conta | `MAIL_USERNAME` |
| `FRONT_URL` | Endereço do painel que vai no link. Para o link abrir no celular, use `http://<IP do computador>:4200` | `http://localhost:4200` |

Sem a conta configurada, o sistema funciona normalmente e só a recuperação avisa que está desligada.

Trocar a `JWT_SECRET` encerra todas as sessões abertas: todo mundo precisa entrar de novo.

Para testar pelo Swagger do cadastro, faça login no Swagger da autenticação, copie o `accessToken` e cole no botão **Authorize**.

---

## Agendamentos (`backend_agendamento`)

`POST /api/agendamentos` (com token):

```json
{
  "clienteId": "id do cliente",
  "procedimentoIds": ["id do procedimento 1", "id do procedimento 2"],
  "data": "2026-12-20",
  "horario": "14:30"
}
```

O login de quem agendou vem do token. A API consulta o `backend_cadastro` para conferir o cliente e os procedimentos, guarda uma cópia de nome, valor e tempo de cada procedimento e calcula o horário de término, o tempo total e o valor total.

Regras:

| Situação | Resposta |
|---|---|
| Campos faltando ou em formato errado | 400 |
| Cliente ou procedimento inexistente, data/horário no passado, fora do horário de funcionamento (08:00 às 20:00, configurável), mais de 10 procedimentos | 422 |
| Cliente já tem outro agendamento que se sobrepõe no mesmo dia | 409 |
| `backend_cadastro` fora do ar, lento demais ou instável | 503 |

Proteção na chamada ao `backend_cadastro` (configurável em `application.properties`):

- **Timeout:** no máximo 2s para conectar e 3s para responder; o agendamento não trava se o cadastro travar.
- **Nova tentativa (Resilience4j Retry):** falha passageira (sem resposta, timeout ou erro 5xx) é tentada mais uma vez; erro 4xx não.
- **Circuit breaker (Resilience4j):** se metade das últimas 10 chamadas falhar, o agendamento para de chamar o cadastro por 15s e responde 503 na hora; depois testa de novo com 2 chamadas.

Consultas: `GET /api/agendamentos/{id}` e `GET /api/agendamentos?data=2026-12-20&clienteId=...` (filtros opcionais, ordem por data e horário).

---

## Comandos úteis

```bash
# Ver os logs de todos os serviços
docker compose logs -f

# Ver os logs de um serviço só
docker compose logs -f backend-auth

# Reconstruir e subir só o front depois de mexer no código
docker compose up --build -d frontend
```

---

## Rodando o front fora do Docker (desenvolvimento)

Útil para ver as mudanças de tela na hora, sem reconstruir a imagem. Os backends podem continuar rodando no Docker.

```bash
cd front_painel_agendamento
npm install
npm start
```

Acesse http://localhost:4200. A tela recarrega sozinha a cada alteração.

---

## Estrutura do projeto

```
projeto-agendamento-studio/
├── backend_autenticacao/        # API de login e usuários (Spring Boot + JWT + PostgreSQL + Flyway)
├── backend_cadastro/            # API de clientes e procedimentos (Spring Boot + MongoDB)
├── backend_agendamento/         # API de agendamentos (Spring Boot + MongoDB)
├── front_painel_agendamento/    # Painel em Angular
│   └── src/app/components/
│       ├── login/               # Tela de login
│       ├── register/            # Tela de cadastro de usuário
│       ├── shared/              # Estilo compartilhado das telas de login e cadastro
│       ├── dashboard/           # Painel principal
│       └── cadastro-pessoa/     # Cadastro de clientes
├── docker-compose.yml           # Sobe os 4 serviços juntos
└── subir-docker.bat             # Atalho para Windows: derruba e sobe tudo
```

---

## Problemas comuns

**`error during connect` ou `docker: command not found`**
O Docker Desktop não está aberto. Abra-o, espere ficar *running* e rode de novo.

**`port is already allocated`**
Alguma das portas (4200, 8080, 8081, 8082, 5432 ou 27017) já está em uso. Feche o programa que está usando a porta (por exemplo um `ng serve` ou um Spring Boot rodando fora do Docker) e suba de novo.

**O front abre, mas o login dá erro**
Veja se o `backend-auth` está de pé com `docker compose ps` e confira os logs com `docker compose logs backend-auth`.

---

## Aviso sobre senhas

A chave do JWT e as senhas dos bancos ficam só no `.env`. As senhas dos usuários de teste do login (`admin123` e `user123`) são **apenas para desenvolvimento**: antes de usar em produção, desligue a criação deles (`app.usuarios-teste.criar=false`).
