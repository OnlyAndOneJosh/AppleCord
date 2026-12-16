# AppleCord installer for Windows
# Usage:
#   Install:    powershell -ExecutionPolicy Bypass -File install.ps1
#   Uninstall:  powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall

param([switch]$Uninstall)

$ErrorActionPreference = "Stop"
$Repo     = "OnlyAndOneJosh/AppleCord"
$Release  = "https://github.com/$Repo/releases/download/devbuild"
$DistDir  = Join-Path $env:APPDATA "AppleCord\dist"
$Files    = @("patcher.js", "preload.js", "renderer.js", "renderer.css")
$Flavors  = @("Discord", "DiscordPTB", "DiscordCanary")

function Write-Step($msg) { Write-Host "  > $msg" -ForegroundColor Cyan }

Write-Host ""
Write-Host "   AppleCord" -ForegroundColor White
Write-Host "   Apple / macOS style Discord (based on Vencord)" -ForegroundColor DarkGray
Write-Host ""

# Find installed Discord versions (newest app-* folder of each flavor)
$targets = @()
foreach ($f in $Flavors) {
    $base = Join-Path $env:LOCALAPPDATA $f
    if (-not (Test-Path $base)) { continue }
    $app = Get-ChildItem $base -Directory -Filter "app-*" |
        Sort-Object { [version]($_.Name -replace "^app-", "") } -Descending |
        Select-Object -First 1
    if ($app) { $targets += [pscustomobject]@{ Name = $f; Resources = Join-Path $app.FullName "resources" } }
}

if ($targets.Count -eq 0) {
    Write-Host "  Discord was not found. Install Discord first: https://discord.com/download" -ForegroundColor Red
    exit 1
}

# Close Discord so its files are not locked
Write-Step "Closing Discord..."
foreach ($f in $Flavors) { Get-Process -Name $f -ErrorAction SilentlyContinue | Stop-Process -Force }
Start-Sleep -Seconds 2

function Remove-OldInjection($resources) {
    # Restore Discord's original app.asar (Vencord and AppleCord rename it to _app.asar)
    $orig = Join-Path $resources "_app.asar"
    $asar = Join-Path $resources "app.asar"
    if (Test-Path $orig) {
        if (Test-Path $asar) { Remove-Item $asar -Force }
        Rename-Item $orig "app.asar"
    }
    $appDir = Join-Path $resources "app"
    if (Test-Path $appDir) { Remove-Item $appDir -Recurse -Force }
}

# Builds a tiny app.asar that loads AppleCord's patcher.js (same idea as Vencord's installer)
function Write-StubAsar($path, $patcherPath) {
    $utf8 = New-Object System.Text.UTF8Encoding $false
    $escaped = $patcherPath.Replace('\', '\\')
    $index = $utf8.GetBytes("require(""$escaped"");")
    $pkg = $utf8.GetBytes('{ "name": "discord", "main": "index.js" }')

    $json = '{"files":{"index.js":{"size":' + $index.Length + ',"offset":"0"},"package.json":{"size":' + $pkg.Length + ',"offset":"' + $index.Length + '"}}}'
    $jsonBytes = $utf8.GetBytes($json)
    $padded = [int]([math]::Ceiling($jsonBytes.Length / 4) * 4)
    $payloadSize = 4 + $padded
    $headerSize = 4 + $payloadSize

    $ms = New-Object System.IO.MemoryStream
    $bw = New-Object System.IO.BinaryWriter($ms)
    $bw.Write([uint32]4)
    $bw.Write([uint32]$headerSize)
    $bw.Write([uint32]$payloadSize)
    $bw.Write([uint32]$jsonBytes.Length)
    $bw.Write($jsonBytes)
    for ($i = $jsonBytes.Length; $i -lt $padded; $i++) { $bw.Write([byte]0) }
    $bw.Write($index)
    $bw.Write($pkg)
    $bw.Flush()
    [System.IO.File]::WriteAllBytes($path, $ms.ToArray())
    $bw.Dispose()
}

if ($Uninstall) {
    foreach ($t in $targets) {
        Write-Step "Removing AppleCord from $($t.Name)..."
        Remove-OldInjection $t.Resources
    }
    Write-Host ""
    Write-Host "  AppleCord was removed. Start Discord again." -ForegroundColor Green
    exit 0
}

# Download the newest build
Write-Step "Downloading the newest AppleCord build..."
New-Item -ItemType Directory -Force -Path $DistDir | Out-Null
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
foreach ($file in $Files) {
    Invoke-WebRequest -UseBasicParsing -Uri "$Release/$file" -OutFile (Join-Path $DistDir $file)
}

# Inject into every Discord we found
$patcher = Join-Path $DistDir "patcher.js"
foreach ($t in $targets) {
    Write-Step "Installing into $($t.Name)..."
    Remove-OldInjection $t.Resources
    $asar = Join-Path $t.Resources "app.asar"
    Rename-Item $asar "_app.asar"
    Write-StubAsar $asar $patcher
}

Write-Host ""
Write-Host "  Done! Start Discord - AppleCord is installed." -ForegroundColor Green
Write-Host "  Tip: Settings > Vencord > Enable window transparency for the see-through look." -ForegroundColor DarkGray
Write-Host ""
