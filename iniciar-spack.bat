@echo off
chcp 65001 >nul
title Spack - Bolao Esportivo
cd /d "%~dp0backend"

echo ============================================
echo   SPACK - Bolao Esportivo  (modo local)
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERRO] Node.js nao encontrado.
  echo Instale o Node.js em https://nodejs.org , reinicie o PC e rode este arquivo de novo.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias e o banco embutido.
  echo (So na primeira vez. Pode levar 1 a 2 minutos, precisa de internet.)
  echo.
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo [ERRO] A instalacao falhou. Confira sua conexao com a internet e tente de novo.
    pause
    exit /b 1
  )
  echo.
)

echo Iniciando o Spack...
echo Na primeira vez ele cria o banco e cadastra a Copa 2026 (uns 20 segundos).
echo O navegador abre sozinho em http://localhost:3000
echo.
echo *** Para PARAR o servidor, feche esta janela. ***
echo.

node local-server.mjs

echo.
echo Servidor encerrado.
pause
