@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Packaging project for upload to the server (excluding node_modules, .env, data)...
powershell -NoProfile -Command ^
  "$src='%~dp0';" ^
  "$dst='%USERPROFILE%\Desktop\task_ai-deploy.zip';" ^
  "if(Test-Path $dst){Remove-Item $dst -Force};" ^
  "$exclude=@('node_modules','data','.git');" ^
  "$excludeFiles=@('.env');" ^
  "$items=Get-ChildItem $src -Force | Where-Object { $exclude -notcontains $_.Name -and $excludeFiles -notcontains $_.Name };" ^
  "Compress-Archive -Path ($items | ForEach-Object { $_.FullName }) -DestinationPath $dst -Force;" ^
  "Write-Output ('Created: ' + $dst);"
echo.
echo Done. Upload task_ai-deploy.zip to your server (see deploy.md).
pause
