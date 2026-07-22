@echo off
REM Registers the WhatsApp bot to auto-start at logon and self-heal.
REM Run once (double-click). Creates a Windows Scheduled Task "WA_AI_Bot".

set TASK=WA_AI_Bot
set BAT=%~dp0run-bot.bat

schtasks /Query /TN %TASK% >nul 2>&1
if %errorlevel%==0 (
  echo Task '%TASK%' already exists. Updating it...
  schtasks /Change /TN %TASK% /TR "\"%BAT%\"" /F >nul
) else (
  schtasks /Create /TN %TASK% /TR "\"%BAT%\"" /SC ONLOGON /RL HIGHEST /F
)

if %errorlevel%==0 (
  echo.
  echo SUCCESS. The bot will now:
  echo   - start automatically every time you log in to Windows
  echo   - restart itself if it ever crashes
  echo.
  echo Starting it now for you...
  start "" "%BAT%"
) else (
  echo Failed to create the scheduled task. Right-click this file and "Run as administrator".
)
pause
