#Requires -Version 5.1
param(
    [switch]$DryRun,
    [switch]$IncludeLegacyBackups,
    [switch]$IncludeOldConfigBackups,
    [int]$ConfigBackupKeepDays = 30
)

$ErrorActionPreference = 'Stop'
$root = Join-Path $env:USERPROFILE '.openclaw'
$targets = @()

function Add-Target([System.IO.FileSystemInfo]$item, [string]$category) {
    if ($null -ne $item) {
        $script:targets += [PSCustomObject]@{
            Category = $category
            Path = $item.FullName
            Size = if ($item.PSIsContainer) {
                (Get-ChildItem $item.FullName -Recurse -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
            } else {
                $item.Length
            }
            IsContainer = $item.PSIsContainer
        }
    }
}

Get-ChildItem (Join-Path $root 'memory') -Filter '*.tmp-*' -File -ErrorAction SilentlyContinue | ForEach-Object { Add-Target $_ 'sqlite-temp' }
Get-ChildItem (Join-Path $root 'agents') -Filter '*.deleted.*' -File -Recurse -ErrorAction SilentlyContinue | ForEach-Object { Add-Target $_ 'deleted-orphan' }
Get-ChildItem (Join-Path $root 'agents') -Filter '*.reset.*' -File -Recurse -ErrorAction SilentlyContinue | ForEach-Object { Add-Target $_ 'reset-backup' }

if ($IncludeLegacyBackups) {
    Get-ChildItem (Join-Path $root 'work\backups') -Directory -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match 'legacy|memory-lancedb-ollama|ontology-legacy' } |
        ForEach-Object { Add-Target $_ 'legacy-backup-dir' }
}

if ($IncludeOldConfigBackups) {
    Get-ChildItem (Join-Path $root 'work\config-backups\global') -File -ErrorAction SilentlyContinue |
        Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$ConfigBackupKeepDays) } |
        ForEach-Object { Add-Target $_ 'old-config-backup' }
}

$totalBytes = ($targets | Measure-Object Size -Sum).Sum
Write-Output '=== junk cleanup plan ==='
if (@($targets).Count -eq 0) {
    Write-Output 'Nothing matched.'
    exit 0
}

$targets |
    Sort-Object Category, Path |
    Select-Object Category, @{N='SizeMB';E={[math]::Round($_.Size/1MB,2)}}, Path |
    Format-Table -AutoSize | Out-String | Write-Output

Write-Output ("Total targets: {0}, total reclaim: {1} MB" -f @($targets).Count, [math]::Round($totalBytes/1MB,2))

if ($DryRun) {
    Write-Output 'Dry run only. No files deleted.'
    exit 0
}

foreach ($target in $targets) {
    if ($target.IsContainer) {
        Remove-Item $target.Path -Recurse -Force
    } else {
        Remove-Item $target.Path -Force
    }
}

Write-Output ("Deleted {0} target(s), freed {1} MB" -f @($targets).Count, [math]::Round($totalBytes/1MB,2))
