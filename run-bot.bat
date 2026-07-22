@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [%date% %time%] WA bot supervisor starting...
:loop
taskkill /F /IM node.exe >nul 2>&1
timeout /t 2 /nobreak >nul
echo [%date% %time%] launching node src\index.js
call node src\index.js
echo [%date% %time%] bot exited (code %errorlevel%), restarting in 5s...
timeout /t 5 /nobreak >nul
goto loop
