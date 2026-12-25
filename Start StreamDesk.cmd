@echo off
cd /d "%~dp0"
if not exist dist\index.html (
  call npm.cmd run build
  if errorlevel 1 pause
)
node server.js
pause
