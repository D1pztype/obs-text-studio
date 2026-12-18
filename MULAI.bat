@echo off
title OBS Text & Counter Studio
cd /d "%~dp0"
echo Menghentikan server lama di port 3456 (jika ada)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3456 " ^| findstr "LISTENING"') do (
  taskkill /F /PID %%a >nul 2>&1
)
echo Memulai OBS Text ^& Counter Studio...
start "" http://localhost:3456
node server.js
pause
