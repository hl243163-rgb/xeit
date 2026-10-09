@echo off
cd /d "%~dp0"
title Xeit - LAN Preview

echo.
echo   ============================================
echo      Xeit  LAN Preview (for phone / tablet)
echo   ============================================
echo.

where node >nul 2>nul
if errorlevel 1 goto nonode

node serve.mjs 8090 --lan %1

echo.
echo   Server stopped. You can close this window.
pause
exit /b 0

:nonode
echo   [ERROR] Node.js not found.
echo   Install it from https://nodejs.org/
echo.
pause
