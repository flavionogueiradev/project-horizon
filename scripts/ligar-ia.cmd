@echo off
rem Liga o Monitor IA: de dois cliques e cole a chave da NVIDIA quando pedir.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0configurar-ia.ps1" %*
echo.
pause
