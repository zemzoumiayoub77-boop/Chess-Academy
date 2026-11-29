@echo off
chcp 65001 >nul
title Chess Academy - mode telephone (reseau local)
cd /d "%~dp0"
echo Adresses de ce PC (utilisez l'adresse IPv4 sur le telephone, meme Wi-Fi) :
ipconfig | findstr /i "IPv4"
echo.
echo Sur le telephone, ouvrez : http://ADRESSE-IPv4:4173/
echo (Si Windows demande d'autoriser Node.js dans le pare-feu, acceptez pour les reseaux prives.)
echo.
node serveur.cjs 4173 --reseau
pause
