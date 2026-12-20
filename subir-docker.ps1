# Sobe o SalãoNaMão no Docker com imagens versionadas e limpa o que ficou velho.
#
#   1. calcula a versão (hash curto do git; "-local" se houver alteração não commitada)
#   2. docker compose build + up -d, com as imagens salaonamao/<servico>:<versao>
#   3. apaga as imagens antigas SÓ deste projeto (salaonamao/* e as antigas projeto_agendamento_studio-*),
#      mantendo a versão atual e qualquer imagem em uso por um container
#   4. apaga imagens soltas (<none>) e o cache de build
#   Antes de tudo, cria o .env com uma chave JWT aleatória se ele ainda não existir.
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

function Initialize-ArquivoEnv {
    # A chave do JWT não fica no git: vem do .env. Na primeira vez, cria um com chave aleatória.
    $arquivo = Join-Path $PSScriptRoot '.env'
    if (Test-Path $arquivo) {
        if (-not (Select-String -Path $arquivo -Pattern '^\s*JWT_SECRET\s*=\s*\S' -Quiet)) {
            throw "O arquivo .env existe, mas está sem JWT_SECRET. Preencha (veja o .env.example) ou apague o .env para criar um novo."
        }
        return
    }
    $bytes = New-Object byte[] 64
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $chave = [Convert]::ToBase64String($bytes)
    Set-Content -Path $arquivo -Value "JWT_SECRET=$chave" -Encoding Ascii
    Write-Host 'Criado o arquivo .env com uma chave JWT nova (ele não vai para o git).' -ForegroundColor Yellow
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
    Initialize-ArquivoEnv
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
