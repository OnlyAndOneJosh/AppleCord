@echo off
title AppleCord Installer
echo.
echo   AppleCord - Apple / macOS style Discord
echo.
echo   [1] Install / update AppleCord
echo   [2] Uninstall AppleCord
echo.
set /p choice="  Choose 1 or 2: "
set "args="
if "%choice%"=="2" set "args=-Uninstall"
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p = Join-Path $env:TEMP applecord-install.ps1; Invoke-WebRequest -UseBasicParsing https://raw.githubusercontent.com/OnlyAndOneJosh/AppleCord/main/installer/install.ps1 -OutFile $p; & $p %args%"
echo.
pause
