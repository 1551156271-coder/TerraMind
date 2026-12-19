@echo off
cd /d "%~dp0"
curl.exe -fsS --max-time 3 http://127.0.0.1:4173/ 2>nul | findstr /i "terramind" >nul
if not errorlevel 1 (
  start "" "http://127.0.0.1:4173/"
  exit /b 0
)
call npm run dev -- --host 127.0.0.1 --port 4173 --strictPort --open
if errorlevel 1 pause
