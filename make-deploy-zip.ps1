$ErrorActionPreference = 'Stop'
$src = $PSScriptRoot
$dst = Join-Path $env:USERPROFILE 'Desktop\task_ai-deploy.zip'
if (Test-Path $dst) { Remove-Item $dst -Force }
$excludeDirs = @('node_modules', 'data', '.git')
$excludeFiles = @('.env', '.env.example' )
$items = Get-ChildItem $src -Force | Where-Object {
  if ($_.PSIsContainer) { $excludeDirs -notcontains $_.Name }
  else { $excludeFiles -notcontains $_.Name }
} | Where-Object { $_.Name -notlike 'bot.*' -and $_.Name -ne 'portfolio-dump.txt' -and $_.Name -ne 'scrape-portfolio.mjs' }
Compress-Archive -Path ($items | ForEach-Object { $_.FullName }) -DestinationPath $dst -Force
$kb = [math]::Round((Get-Item $dst).Length / 1KB)
Write-Output ("Created: " + $dst + " (" + $kb + " KB)")
