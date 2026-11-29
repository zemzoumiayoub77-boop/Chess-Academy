@echo off
chcp 65001 >nul
title Chess Academy Offline
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js n'est pas installe. Installez-le une fois depuis le fichier d'installation hors ligne (voir LISEZMOI.txt^), puis relancez.
  pause
  exit /b 1
)
start "" "http://localhost:4173/"
node serveur.cjs 4173
pause
