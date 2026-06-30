param(
  [string]$Destination = (Join-Path $env:USERPROFILE "OneDrive"),
  [switch]$NoIncludeWorkspace,
  [switch]$OnlyConfig,
  [switch]$NoVerify
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command openclaw -ErrorAction SilentlyContinue)) {
  throw "openclaw CLI not found in PATH"
}

if (-not (Test-Path -LiteralPath $Destination -PathType Container)) {
  throw "Backup destination folder not found: $Destination"
}

$args = @("backup", "create", "--output", $Destination)

if (-not $NoVerify) {
  $args += "--verify"
}

if ($NoIncludeWorkspace) {
  $args += "--no-include-workspace"
}

if ($OnlyConfig) {
  $args += "--only-config"
}

Write-Host "Running official OpenClaw backup: openclaw $($args -join ' ')"
& openclaw @args

if ($LASTEXITCODE -ne 0) {
  throw "openclaw backup create failed with exit code $LASTEXITCODE"
}
