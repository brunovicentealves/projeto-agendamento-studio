@echo off
rem Atalho para o subir-docker.ps1 (imagens versionadas + limpeza das antigas).
rem Para escolher a versao:  subir-docker.bat -Versao 1.2.0
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0subir-docker.ps1" %*
echo.
pause
