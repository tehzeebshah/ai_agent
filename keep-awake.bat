@echo off
echo ============================================================
echo  Keep PC awake so the WhatsApp bot runs non-stop
echo  (Run this ONCE as Administrator)
echo ============================================================
echo.
echo Disabling sleep and hibernate while plugged in / on battery...

powercfg /change standby-timeout-ac 0
powercfg /change standby-timeout-dc 0
powercfg /change hibernate-timeout-ac 0
powercfg /change hibernate-timeout-dc 0
powercfg /hibernate off

echo.
echo Done. Your PC will no longer go to sleep on its own, so the bot
echo keeps replying as long as the PC is powered on.
echo.
echo NOTE: this does NOT help if you SHUT DOWN the PC. For replies
echo while the PC is fully off, you need a cloud VPS (see deploy.md).
echo.
pause
