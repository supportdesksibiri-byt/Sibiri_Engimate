# Starts the local MongoDB and Redis that `pnpm dev` needs (Windows). Safe to run twice.
# Usage (inside backend/):  pnpm services
$ErrorActionPreference = "Stop"
$temp = $env:TEMP
$home_ = Join-Path $env:LOCALAPPDATA "EngiMate"

function Test-Port($port) {
  [bool](Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)
}

function Start-Service-Once($name, $port, $exe, $arguments, $workDir) {
  if (Test-Port $port) { Write-Host "$name already running on port $port"; return }
  if (-not $exe) { throw "$name program not found. Check the folder under $temp." }
  New-Item -ItemType Directory -Force $workDir | Out-Null
  Start-Process -FilePath $exe -ArgumentList $arguments -WorkingDirectory $workDir -WindowStyle Hidden
  for ($i = 0; $i -lt 20 -and -not (Test-Port $port); $i++) { Start-Sleep -Milliseconds 500 }
  if (Test-Port $port) { Write-Host "$name started on port $port" } else { throw "$name did not start." }
}

$mongo = Get-ChildItem "$temp\engimate-integration-mongodb-*" -Recurse -Filter mongod.exe -ErrorAction SilentlyContinue | Select-Object -First 1
$redis = Get-ChildItem "$temp\engimate-integration-redis-*" -Recurse -Filter redis-server.exe -ErrorAction SilentlyContinue | Select-Object -First 1
$mongoData = Join-Path $home_ "mongodb"
Start-Service-Once "MongoDB" 27017 $mongo.FullName "--dbpath `"$mongoData`" --bind_ip 127.0.0.1" $mongoData
Start-Service-Once "Redis" 6379 $redis.FullName "--bind 127.0.0.1" (Join-Path $home_ "redis")
