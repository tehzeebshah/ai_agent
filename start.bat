@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo  WhatsApp AI Agent - single instance launcher
echo ============================================================
echo.
echo  Closing any existing node instances to prevent conflicts...
taskkill /F /IM node.exe >nul 2>&1
timeout /t 3 /nobreak >nul
echo  Starting the bot (ONE instance)...
echo  Keep this window open. You will see a PAIRING CODE below.
echo.
call node src\index.js
echo.
echo ============================================================
echo  The bot stopped. (If it exited unexpectedly, note the error above)
echo ============================================================
pause
