# Sobe o SalãoNaMão no Docker com imagens versionadas e limpa o que ficou velho.
#
#   1. calcula a versão (hash curto do git; "-local" se houver alteração não commitada)
#   2. docker compose build + up -d, com as imagens salaonamao/<servico>:<versao>
#   3. apaga as imagens antigas SÓ deste projeto (salaonamao/* e as antigas projeto_agendamento_studio-*),
#      mantendo a versão atual e qualquer imagem em uso por um container
#   4. apaga imagens soltas (<none>) e o cache de build
#   Antes de tudo, completa o .env (chave JWT e usuário/senha do PostgreSQL e do MongoDB) com valores
#   aleatórios e, se os bancos já tinham dados, troca a senha lá dentro (os dados ficam).
#   O histórico de builds do Docker Desktop é limpo no começo (antes do build): sobra só o da última subida.
#
# Não mexe em postgres, mongo, kubernetes nem em nenhuma outra imagem. Os volumes (dados) ficam.
#
# Uso:  .\subir-docker.ps1                 (versão automática)
#       .\subir-docker.ps1 -Versao 1.2.0   (versão escolhida)
#       .\subir-docker.ps1 -SemLimpeza     (só sobe, não apaga nada)

param(
    [string]$Versao,
    [switch]$SemLimpeza
)

# Continue: no PowerShell 5.1, stderr de comando nativo com "Stop" derruba o script.
# Os erros do docker são tratados pelo código de saída em Invoke-Docker.
$ErrorActionPreference = 'Continue'
Set-Location -Path $PSScriptRoot

# Repositórios de imagem que pertencem a este projeto (os únicos que a limpeza pode apagar)
$repositoriosDoProjeto = '^(salaonamao/|projeto_agendamento_studio-)'

function Write-Etapa([string]$texto) {
    Write-Host ''
    Write-Host '==========================================' -ForegroundColor Cyan
    Write-Host " $texto" -ForegroundColor Cyan
    Write-Host '==========================================' -ForegroundColor Cyan
}

function Invoke-Docker {
    # roda o docker e para o script se ele falhar
    & docker @args
    if ($LASTEXITCODE -ne 0) { throw "Falhou: docker $($args -join ' ')" }
}

function Assert-DockerRespondendo([string]$depoisDe) {
    & docker version --format '{{.Server.Version}}' *> $null
    if ($LASTEXITCODE -ne 0) {
        throw "O Docker parou de responder depois de $depoisDe. Reinicie o Docker Desktop (ou rode: docker desktop restart) e depois: docker compose up -d"
    }
}

function Get-VersaoAutomatica {
    $hash = (& git rev-parse --short HEAD 2>$null)
    if ($LASTEXITCODE -ne 0 -or -not $hash) {
        return (Get-Date -Format 'yyyyMMdd-HHmm')   # fora de um repositório git
    }
    $alterado = (& git status --porcelain 2>$null)
    if ($alterado) { return "$hash-local" }
    return $hash
}

function New-ValorAleatorio([int]$tamanho) {
    # letras e números: sem caracteres especiais, para não quebrar a URL do Mongo nem o SQL
    $letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'.ToCharArray()
    $bytes = New-Object byte[] $tamanho
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    return -join ($bytes | ForEach-Object { $letras[$_ % $letras.Length] })
}

function New-ChaveJwt {
    $bytes = New-Object byte[] 64
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    return [Convert]::ToBase64String($bytes)
}

function Read-ArquivoEnv([string]$arquivo) {
    $valores = @{}
    if (Test-Path $arquivo) {
        Get-Content $arquivo | ForEach-Object {
            if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') { $valores[$Matches[1]] = $Matches[2] }
        }
    }
    return $valores
}

function Initialize-ArquivoEnv {
    # Segredos não ficam no git: vêm do .env. O que faltar no arquivo é criado aqui, com valor aleatório.
    # Devolve os nomes das variáveis que foram criadas agora.
    $arquivo = Join-Path $PSScriptRoot '.env'
    $atuais = Read-ArquivoEnv $arquivo
    $padroes = [ordered]@{
        JWT_SECRET        = { New-ChaveJwt }
        POSTGRES_USER     = { 'auth' }
        POSTGRES_PASSWORD = { New-ValorAleatorio 32 }
        MONGO_USER        = { 'admin' }
        MONGO_PASSWORD    = { New-ValorAleatorio 32 }
    }
    $criadas = @()
    $linhas = @()
    foreach ($nome in $padroes.Keys) {
        if (-not $atuais[$nome]) {
            $linhas += "$nome=$(& $padroes[$nome])"
            $criadas += $nome
        }
    }
    if ($criadas.Count -gt 0) {
        if ((Test-Path $arquivo) -and ((Get-Content $arquivo -Raw) -notmatch "(\r?\n)$")) {
            Add-Content -Path $arquivo -Value '' -Encoding Ascii
        }
        Add-Content -Path $arquivo -Value $linhas -Encoding Ascii
        Write-Host "Criado no .env (fora do git): $($criadas -join ', ')" -ForegroundColor Yellow
    }
    return $criadas
}

function Wait-Container([string]$servico, [string[]]$teste) {
    for ($i = 0; $i -lt 30; $i++) {
        & docker compose exec -T $servico @teste *> $null
        if ($LASTEXITCODE -eq 0) { return }
        Start-Sleep -Seconds 2
    }
    throw "O $servico não ficou pronto a tempo. Veja: docker compose logs $servico"
}

function Update-SenhasDosBancos([string[]]$criadas) {
    # Postgres e Mongo só usam a senha do .env quando o volume é criado. Se o volume já existia
    # (com as senhas antigas auth123/admin123), troca a senha lá dentro para a nova do .env.
    # Roda só quando a senha acabou de ser criada no .env; em volume novo não muda nada.
    if (-not ($criadas -contains 'POSTGRES_PASSWORD' -or $criadas -contains 'MONGO_PASSWORD')) { return }
    $valores = Read-ArquivoEnv (Join-Path $PSScriptRoot '.env')

    Write-Etapa 'Trocando as senhas dentro dos bancos (os dados ficam)'
    Invoke-Docker compose up -d postgres-auth mongodb

    if ($criadas -contains 'POSTGRES_PASSWORD') {
        $usuario = $valores['POSTGRES_USER']
        Wait-Container 'postgres-auth' @('pg_isready', '-U', $usuario, '-d', 'auth_db')
        # dentro do container o psql entra sem senha (conexão local)
        Invoke-Docker compose exec -T postgres-auth psql -U $usuario -d auth_db -v ON_ERROR_STOP=1 `
            -c "ALTER USER $usuario WITH PASSWORD '$($valores['POSTGRES_PASSWORD'])';"
        Write-Host 'PostgreSQL: senha trocada.'
    }

    if ($criadas -contains 'MONGO_PASSWORD') {
        $usuario = $valores['MONGO_USER']
        $nova = $valores['MONGO_PASSWORD']
        Wait-Container 'mongodb' @('mongosh', '--quiet', '--eval', "db.adminCommand('ping')")
        & docker compose exec -T mongodb mongosh --quiet -u $usuario -p admin123 --authenticationDatabase admin `
            --eval "db.getSiblingDB('admin').changeUserPassword('$usuario', '$nova')" *> $null
        if ($LASTEXITCODE -eq 0) {
            Write-Host 'MongoDB: senha trocada.'
        } else {
            # volume novo: o usuário já nasceu com a senha nova
            & docker compose exec -T mongodb mongosh --quiet -u $usuario -p $nova --authenticationDatabase admin `
                --eval "db.adminCommand('ping')" *> $null
            if ($LASTEXITCODE -ne 0) {
                throw 'Não consegui trocar a senha do MongoDB: nem a senha antiga (admin123) nem a nova funcionaram.'
            }
            Write-Host 'MongoDB: já está com a senha nova.'
        }
    }
}

function Get-ImagensDoProjeto {
    & docker images --format '{{.Repository}}|{{.Tag}}|{{.ID}}' |
        ForEach-Object {
            $repositorio, $tag, $id = $_ -split '\|'
            [pscustomobject]@{ Repositorio = $repositorio; Tag = $tag; Id = $id }
        } |
        Where-Object { $_.Repositorio -match $repositoriosDoProjeto }
}

function Remove-ImagensAntigas([string]$versaoAtual) {
    # imagens usadas por qualquer container (rodando ou parado) nunca são apagadas
    $emUso = @(& docker ps -a --format '{{.Image}}' | ForEach-Object {
        (& docker image inspect --format '{{.Id}}' $_ 2>$null)
    }) | Where-Object { $_ } | ForEach-Object { $_.Substring(7, 12) }   # "sha256:" + 12 primeiros

    $antigas = Get-ImagensDoProjeto | Where-Object { $_.Tag -ne $versaoAtual -and $emUso -notcontains $_.Id }
    if (-not $antigas) {
        Write-Host 'Nenhuma imagem antiga do projeto para apagar.'
        return
    }
    foreach ($imagem in $antigas) {
        $nome = if ($imagem.Tag -eq '<none>') { $imagem.Id } else { "$($imagem.Repositorio):$($imagem.Tag)" }
        Write-Host "Apagando $nome"
        & docker rmi $nome | Out-Null
    }
}

try {
    $criadasNoEnv = Initialize-ArquivoEnv
    if (-not $Versao) { $Versao = Get-VersaoAutomatica }
    $env:VERSAO = $Versao

    if (-not $SemLimpeza) {
        # O histórico é limpo ANTES do build: apagar os registros de builds recém-terminados
        # trava o Docker Desktop (erro 500 em tudo até reiniciar). Assim, o histórico mostra
        # só os builds da última subida, e eles somem na próxima.
        Write-Etapa 'Limpando o histórico de builds anterior'
        & docker buildx history rm --all *> $null
        if ($LASTEXITCODE -ne 0) {
            Write-Host 'Não deu para limpar o histórico pelo terminal: apague em Docker Desktop > Builds.' -ForegroundColor Yellow
        }
        Assert-DockerRespondendo 'limpar o histórico de builds'
    }

    Update-SenhasDosBancos $criadasNoEnv

    Write-Etapa "Construindo as imagens - versão $Versao"
    Invoke-Docker compose build

    Write-Etapa 'Subindo os containers'
    Invoke-Docker compose up -d --remove-orphans

    if (-not $SemLimpeza) {
        Write-Etapa 'Apagando imagens antigas do projeto'
        Remove-ImagensAntigas $Versao

        Write-Etapa 'Apagando imagens soltas e cache de build'
        Invoke-Docker image prune -f
        Assert-DockerRespondendo 'apagar imagens soltas'
        Invoke-Docker builder prune -f
        Assert-DockerRespondendo 'apagar o cache de build'
    }

    Write-Etapa 'Pronto'
    Invoke-Docker compose ps
    Write-Host ''
    Write-Host 'Imagens do projeto:'
    Get-ImagensDoProjeto | ForEach-Object { Write-Host "  $($_.Repositorio):$($_.Tag)" }
    Write-Host ''
    Write-Host 'Front:       http://localhost:4200'
    Write-Host 'Auth:        http://localhost:8080'
    Write-Host 'Cadastro:    http://localhost:8081'
    Write-Host 'Agendamento: http://localhost:8082'
}
catch {
    Write-Host ''
    Write-Host "[ERRO] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host 'O Docker Desktop está aberto? Veja o log acima.' -ForegroundColor Red
    exit 1
}
