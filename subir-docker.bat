@echo off
cd /d "%~dp0"

echo ==========================================
echo  Derrubando containers antigos...
echo ==========================================
docker compose down --remove-orphans
if errorlevel 1 (
    echo.
    echo [ERRO] Falha no docker compose down. O Docker Desktop esta aberto?
    pause
    exit /b 1
)

echo.
echo ==========================================
echo  Subindo todos os projetos...
echo ==========================================
docker compose up --build -d
if errorlevel 1 (
    echo.
    echo [ERRO] Falha ao subir os containers. Veja o log acima.
    pause
    exit /b 1
)

echo.
docker compose ps
echo.
echo Front:    http://localhost:4200
echo Auth:     http://localhost:8080
echo Cadastro: http://localhost:8081
echo Agendamento: http://localhost:8082
echo.
pause
