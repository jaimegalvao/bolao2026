@echo off
chcp 65001 >nul
title Spack - Gerar dados de teste de pontuacao
cd /d "%~dp0backend"
echo ============================================
echo   Gerar dados de TESTE de pontuacao
echo ============================================
echo.
echo IMPORTANTE: o bolao precisa estar ABERTO (iniciar-spack.bat rodando).
echo.
echo Isto vai:
echo  - cadastrar o Joao (joao@spack.com / joao123)
echo  - criar a liga "Liga Teste" com Joao e o Admin
echo  - fazer palpites aleatorios para os dois
echo  - lancar resultados e apurar o ranking
echo.
pause
node gerar-dados-teste.mjs
echo.
pause
