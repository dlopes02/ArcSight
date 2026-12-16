@echo off
title ArcSight - FPS Sensitivity Converter & 3D Aim Arena
cd /d "%~dp0"
echo ===================================================
echo   A iniciar o ArcSight...
echo   O navegador abrira automaticamente em 3 segundos.
echo   (Deixe esta janela aberta enquanto estiver usando)
echo ===================================================
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:5173"
call npm.cmd run dev
pause
