param(
  [Parameter(Mandatory=$true)][string]$Image,
  [Parameter(Mandatory=$true)][string]$Text,
  [Parameter(Mandatory=$true)][string]$Out,
  [ValidateSet('vit_b','vit_l')][string]$Sam = 'vit_b',
  [double]$BoxThreshold = 0.25,
  [double]$TextThreshold = 0.20,
  [switch]$Cpu
)

$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$workspaceRoot = Resolve-Path (Join-Path $scriptDir '..\..\..')
$toolRoot = Join-Path $workspaceRoot 'tools\segment-anything-mask'
$python = Join-Path $toolRoot '.venv\Scripts\python.exe'
$runner = Join-Path $toolRoot 'run_grounded_sam_hq.py'

if (!(Test-Path $python)) { throw "missing python: $python" }
if (!(Test-Path $runner)) { throw "missing runner: $runner" }
if (!(Test-Path $Image)) { throw "missing image: $Image" }

New-Item -ItemType Directory -Force -Path $Out | Out-Null

$args = @(
  $runner,
  '--image', $Image,
  '--text', $Text,
  '--out', $Out,
  '--box-threshold', ([string]$BoxThreshold),
  '--text-threshold', ([string]$TextThreshold),
  '--sam', $Sam
)
if ($Cpu) { $args += '--cpu' }

& $python @args
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "done: $Out"
Write-Host "preview: $(Join-Path $Out 'mask_preview_red.png')"
Write-Host "mask: $(Join-Path $Out 'mask.png')"
Write-Host "bbox: $(Join-Path $Out 'bbox_preview.png')"
