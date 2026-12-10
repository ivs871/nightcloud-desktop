@echo off
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
  echo Install Node.js LTS first: https://nodejs.org/
  pause
  exit /b 1
)
if not exist node_modules\.bin\electron.cmd (
  call npm install
  if errorlevel 1 (pause & exit /b 1)
)
call npm start
if errorlevel 1 pause
