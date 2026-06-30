param(
  [string]$ModelRoot = "",
  [switch]$Force
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($ModelRoot)) {
  $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
  $workspaceRoot = Resolve-Path (Join-Path $scriptDir "..\..\..")
  $ModelRoot = Join-Path $workspaceRoot "models\segment_anything"
}

$groundingDir = Join-Path $ModelRoot "grounding-dino"
$samDir = Join-Path $ModelRoot "sams"
New-Item -ItemType Directory -Force -Path $groundingDir, $samDir | Out-Null

$files = @(
  @{
    Url = "https://huggingface.co/ShilongLiu/GroundingDINO/resolve/main/GroundingDINO_SwinT_OGC.cfg.py"
    Out = Join-Path $groundingDir "GroundingDINO_SwinT_OGC.cfg.py"
    Resume = $false
    ExpectedBytes = 1006
  },
  @{
    Url = "https://huggingface.co/ShilongLiu/GroundingDINO/resolve/main/groundingdino_swint_ogc.pth"
    Out = Join-Path $groundingDir "groundingdino_swint_ogc.pth"
    Resume = $true
    ExpectedBytes = 693997677
  },
  @{
    Url = "https://huggingface.co/lkeab/hq-sam/resolve/main/sam_hq_vit_b.pth"
    Out = Join-Path $samDir "sam_hq_vit_b.pth"
    Resume = $true
    ExpectedBytes = 379335069
  },
  @{
    Url = "https://huggingface.co/lkeab/hq-sam/resolve/main/sam_hq_vit_l.pth"
    Out = Join-Path $samDir "sam_hq_vit_l.pth"
    Resume = $true
    ExpectedBytes = 1249524607
  }
)

foreach ($file in $files) {
  if ((Test-Path $file.Out) -and -not $Force) {
    Write-Host "exists: $($file.Out)"
    continue
  }

  Write-Host "download: $($file.Url)"
  Write-Host "    out: $($file.Out)"
  $curl = Get-Command curl.exe -ErrorAction SilentlyContinue
  if ($curl) {
    for ($attempt = 1; $attempt -le 200; $attempt++) {
      $currentBytes = 0
      if (Test-Path $file.Out) {
        $currentBytes = (Get-Item $file.Out).Length
      }
      if ($currentBytes -ge $file.ExpectedBytes) {
        Write-Host "complete: $($file.Out) ($currentBytes bytes)"
        break
      }

      Write-Host "attempt $attempt current=$currentBytes expected=$($file.ExpectedBytes)"
      $curlArgs = @("--location", "--fail", "--retry", "3", "--retry-delay", "5", "--ssl-no-revoke", "--output", $file.Out)
      if ($file.Resume -and (Test-Path $file.Out)) {
        $curlArgs = @("--location", "--fail", "--retry", "3", "--retry-delay", "5", "--ssl-no-revoke", "--continue-at", "-", "--output", $file.Out)
      }
      & $curl.Source @curlArgs $file.Url
      if ($LASTEXITCODE -ne 0) {
        Write-Host "curl failed with exit code $LASTEXITCODE; retrying..."
        Start-Sleep -Seconds 8
      }
    }

    $finalBytes = 0
    if (Test-Path $file.Out) {
      $finalBytes = (Get-Item $file.Out).Length
    }
    if ($finalBytes -lt $file.ExpectedBytes) {
      throw "download incomplete: $($file.Out) $finalBytes/$($file.ExpectedBytes)"
    }
  } else {
    Invoke-WebRequest -Uri $file.Url -OutFile $file.Out
  }
}

Write-Host "done: $ModelRoot"
