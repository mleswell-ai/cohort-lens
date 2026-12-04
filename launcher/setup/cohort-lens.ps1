# Cohort Lens launcher for Windows
# 1. Checks for Ollama (local AI). If missing, asks, then installs it with winget or the official installer.
# 2. Starts Ollama and downloads the AI model once (about 2 GB).
# 3. Serves Cohort Lens at http://localhost:8765 (this computer only) and opens it in the browser.
# Ollama accepts requests from localhost pages by default, so no security settings are changed.
# Pupil data never leaves this computer: Cohort Lens reads files in the browser and the model runs locally.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # much faster downloads in Windows PowerShell 5.1
$Model = if ($env:COHORT_LENS_MODEL) { $env:COHORT_LENS_MODEL } else { 'llama3.2:3b' }
$Root  = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$App   = Join-Path $Root 'cohort-lens.html'
$Api   = 'http://127.0.0.1:11434'
function Say($m, $c = 'Gray') { Write-Host "  $m" -ForegroundColor $c }
function Up { try { Invoke-RestMethod "$Api/api/tags" -TimeoutSec 2 | Out-Null; $true } catch { $false } }
function FindOllama {
  $c = @("$env:LOCALAPPDATA\Programs\Ollama\ollama.exe", "$env:ProgramFiles\Ollama\ollama.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $c) { $g = Get-Command ollama -ErrorAction SilentlyContinue; if ($g) { $c = $g.Source } }
  return $c }
Clear-Host
Write-Host ""; Write-Host "  Cohort Lens" -ForegroundColor White; Write-Host "  KS4 assessment analytics, running on this computer" -ForegroundColor DarkGray; Write-Host ""
if (-not (Test-Path $App)) { Say "cohort-lens.html is missing from this folder. Unzip the whole kit and try again." Red; exit 1 }

$ai = $true
if (-not (Up)) {
  $exe = FindOllama
  if (-not $exe) {
    Say "Local AI is optional. It lets Cohort Lens write summaries and answer questions, on this computer only."
    $a = Read-Host "  Install the free Ollama app (about 1.5 GB download)? [Y/n]"
    if ($a -match '^[Nn]') { $ai = $false; Say "OK, starting without local AI. You can run this again later." }
    else {
      Say "Installing Ollama. This can take a few minutes..." Cyan
      if (Get-Command winget -ErrorAction SilentlyContinue) {
        try { winget install --id Ollama.Ollama -e --silent --accept-package-agreements --accept-source-agreements | Out-Host } catch { }
      }
      if (-not (FindOllama)) {
        Say "Downloading the official Ollama installer..." Cyan
        try {
          $tmp = Join-Path $env:TEMP 'OllamaSetup.exe'
          Invoke-WebRequest 'https://ollama.com/download/OllamaSetup.exe' -OutFile $tmp -UseBasicParsing
          Start-Process $tmp -ArgumentList '/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART' -Wait
        } catch { Say "The download failed: $($_.Exception.Message)" Yellow }
      }
      $exe = FindOllama
      if (-not $exe) { Say "Ollama didn't install. Your IT team may need to install it. Starting without local AI." Yellow; $ai = $false }
    }
  }
  if ($ai -and $exe) {
    Say "Starting Ollama..."
    Start-Process $exe -ArgumentList 'serve' -WindowStyle Hidden
    for ($i = 0; $i -lt 40 -and -not (Up); $i++) { Start-Sleep -Milliseconds 500 }
    if (-not (Up)) { Say "Ollama didn't start. Starting Cohort Lens without local AI." Yellow; $ai = $false }
  }
}
if ($ai -and (Up)) {
  $have = @((Invoke-RestMethod "$Api/api/tags").models | ForEach-Object { $_.name })
  if ($have -notcontains $Model) {
    Say "Downloading the AI model $Model (about 2 GB, once only)..." Cyan
    $exe = FindOllama
    if ($exe) { & $exe pull $Model; if ($LASTEXITCODE -ne 0) { Say "The model download didn't finish. Cohort Lens will still open; run this again to retry." Yellow } } else { Invoke-RestMethod "$Api/api/pull" -Method Post -Body (@{model=$Model;stream=$false} | ConvertTo-Json) -ContentType 'application/json' | Out-Null }
  }
  Say "Local AI ready: $Model" Green
}

# Serve the app on this computer only, then open it.
$port = 8765
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$port/")
try { $l.Start() } catch { Say "Port $port is busy. Opening the file directly instead (local AI may need setting up in the app)." Yellow; Start-Process $App; exit 0 }
Start-Process "http://localhost:$port/"
Write-Host ""; Say "Cohort Lens is open in your browser: http://localhost:$port" Green
Say "Keep this window open while you work. Close it to stop Cohort Lens." ; Write-Host ""
$bytes = [IO.File]::ReadAllBytes($App)
while ($l.IsListening) {
  $ctx = $l.GetContext(); $res = $ctx.Response
  $path = $ctx.Request.Url.AbsolutePath
  if ($path -eq '/' -or $path -eq '/index.html' -or $path -eq '/cohort-lens.html') {
    $res.ContentType = 'text/html; charset=utf-8'; $res.Headers.Add('X-Content-Type-Options','nosniff'); $res.Headers.Add('Referrer-Policy','no-referrer'); $res.Headers.Add('Cache-Control','no-store')
    $res.ContentLength64 = $bytes.Length; $res.OutputStream.Write($bytes, 0, $bytes.Length)
  } else { $res.StatusCode = 404 }
  $res.Close()
}
