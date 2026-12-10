# Rigenera Ricerche.zip (entrambe le ricerche) nella cartella superiore. Uso: powershell -File crea-zip.ps1
$src = $PSScriptRoot
$out = Join-Path (Split-Path $src -Parent) "Ricerche.zip"
$tmp = Join-Path $env:TEMP "ricerche-zip"
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory $tmp | Out-Null
Get-ChildItem $src -Force | Where-Object { $_.Name -notin @('.git','.claude','crea-zip.ps1') } | Copy-Item -Destination $tmp -Recurse
Compress-Archive -Path (Join-Path $tmp '*') -DestinationPath $out -Force
Remove-Item $tmp -Recurse -Force
Write-Output "Creato: $out"
