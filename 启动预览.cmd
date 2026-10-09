@echo off
cd /d "%~dp0"
title Xeit - Local Preview

echo.
echo   ============================================
echo      Xeit  Local Preview
echo   ============================================
echo.

where node >nul 2>nul
if errorlevel 1 goto nonode

node serve.mjs %1

echo.
echo   Server stopped. You can close this window.
pause
exit /b 0

:nonode
echo   [ERROR] Node.js not found.
echo   Install it from https://nodejs.org/
echo.
pause
