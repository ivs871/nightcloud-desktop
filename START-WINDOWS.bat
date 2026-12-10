@echo off
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
  echo Install Node.js LTS first: https://nodejs.org/
  pause
  exit /b 1
)
if not exist node_modules\.bin\electron.cmd (
  call npm install --no-audit --no-fund --foreground-scripts --loglevel=verbose --fetch-retries=1 --fetch-timeout=60000
  if errorlevel 1 (pause & exit /b 1)
)
call npm start
if errorlevel 1 pause
