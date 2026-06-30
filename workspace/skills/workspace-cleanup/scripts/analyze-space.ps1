#Requires -Version 5.1
param(
    [int]$CheckpointKeep = 3,
    [int]$TopFiles = 15,
    [switch]$Json
)

$ErrorActionPreference = 'Stop'
$root = Join-Path $env:USERPROFILE '.openclaw'
$agentsRoot = Join-Path $root 'agents'
$memoryRoot = Join-Path $root 'memory'
$workRoot = Join-Path $root 'work'

function Get-SizeMB([long]$bytes) {
    if (-not $bytes) { return 0 }
    return [math]::Round($bytes / 1MB, 2)
}

function Get-DirBytes($path) {
    if (-not (Test-Path $path)) { return 0 }
    return (Get-ChildItem $path -Recurse -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
}

$topDirs = Get-ChildItem $root -Directory -ErrorAction SilentlyContinue | ForEach-Object {
    [PSCustomObject]@{
        Name = $_.Name
        SizeMB = Get-SizeMB (Get-DirBytes $_.FullName)
    }
} | Sort-Object SizeMB -Descending

$tmpFiles = Get-ChildItem $memoryRoot -Filter '*.tmp-*' -File -ErrorAction SilentlyContinue
$deletedFiles = Get-ChildItem $agentsRoot -Filter '*.deleted.*' -File -Recurse -ErrorAction SilentlyContinue
$resetFiles = Get-ChildItem $agentsRoot -Filter '*.reset.*' -File -Recurse -ErrorAction SilentlyContinue
$checkpointFiles = Get-ChildItem $agentsRoot -Filter '*.checkpoint.*' -File -Recurse -ErrorAction SilentlyContinue
$legacyBackupDirs = @(Get-ChildItem (Join-Path $workRoot 'backups') -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match 'legacy|memory-lancedb-ollama|ontology-legacy' })
$oldConfigBackups = @(Get-ChildItem (Join-Path $workRoot 'config-backups\global') -File -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) })

$checkpointSeed = foreach ($file in $checkpointFiles) {
    if ($file.Name -match '^(?<session>[0-9a-f-]{36})\.checkpoint\.') {
        $sessionId = $matches.session
    } else {
        $sessionId = 'unknown'
    }
    $agentId = ($file.FullName -split '\\agents\\')[1].Split('\\')[0]
    [PSCustomObject]@{
        Agent = $agentId
        SessionId = $sessionId
        File = $file
    }
}

$checkpointGroups = @($checkpointSeed) | Group-Object Agent, SessionId | ForEach-Object {
    $files = $_.Group.File | Sort-Object LastWriteTime -Descending
    $allBytes = ($files | Measure-Object Length -Sum).Sum
    $reclaimBytes = (($files | Select-Object -Skip $CheckpointKeep) | Measure-Object Length -Sum).Sum
    [PSCustomObject]@{
        Agent = $_.Group[0].Agent
        Session = if ($_.Group[0].SessionId -eq 'unknown') { 'unknown' } else { $_.Group[0].SessionId.Substring(0,8) }
        Count = $files.Count
        SizeMB = Get-SizeMB $allBytes
        ReclaimMB = Get-SizeMB $reclaimBytes
    }
}

$topFilesReport = Get-ChildItem $root -Recurse -File -ErrorAction SilentlyContinue |
    Sort-Object Length -Descending |
    Select-Object -First $TopFiles @{N='Path';E={$_.FullName.Replace($root + '\\','')}}, @{N='SizeMB';E={Get-SizeMB $_.Length}}

$result = [PSCustomObject]@{
    generatedAt = Get-Date
    topDirectories = $topDirs
    summary = [PSCustomObject]@{
        totalSizeMB = Get-SizeMB (Get-DirBytes $root)
        sqliteTempCount = @($tmpFiles).Count
        sqliteTempMB = Get-SizeMB (($tmpFiles | Measure-Object Length -Sum).Sum)
        deletedCount = @($deletedFiles).Count
        deletedMB = Get-SizeMB (($deletedFiles | Measure-Object Length -Sum).Sum)
        resetCount = @($resetFiles).Count
        resetMB = Get-SizeMB (($resetFiles | Measure-Object Length -Sum).Sum)
        checkpointCount = @($checkpointFiles).Count
        checkpointMB = Get-SizeMB (($checkpointFiles | Measure-Object Length -Sum).Sum)
        checkpointReclaimMB = Get-SizeMB (($checkpointGroups | Measure-Object ReclaimMB -Sum).Sum * 1MB)
        legacyBackupDirCount = @($legacyBackupDirs).Count
        legacyBackupMB = Get-SizeMB (($legacyBackupDirs | ForEach-Object { Get-DirBytes $_.FullName } | Measure-Object -Sum).Sum)
        oldConfigBackupCount = @($oldConfigBackups).Count
        oldConfigBackupMB = Get-SizeMB (($oldConfigBackups | Measure-Object Length -Sum).Sum)
    }
    checkpointBreakdown = $checkpointGroups | Sort-Object ReclaimMB -Descending
    topFiles = $topFilesReport
}

if ($Json) {
    $result | ConvertTo-Json -Depth 6
    exit 0
}

Write-Output '=== .openclaw top-level sizes ==='
$topDirs | Format-Table -AutoSize | Out-String | Write-Output
Write-Output '=== cleanup summary ==='
Write-Output ("Total size: {0} MB" -f $result.summary.totalSizeMB)
Write-Output ("SQLite tmp: {0} file(s), {1} MB" -f $result.summary.sqliteTempCount, $result.summary.sqliteTempMB)
Write-Output ("Deleted orphans: {0} file(s), {1} MB" -f $result.summary.deletedCount, $result.summary.deletedMB)
Write-Output ("Reset backups: {0} file(s), {1} MB" -f $result.summary.resetCount, $result.summary.resetMB)
Write-Output ("Checkpoints: {0} file(s), {1} MB total, {2} MB reclaim if keep {3}" -f $result.summary.checkpointCount, $result.summary.checkpointMB, $result.summary.checkpointReclaimMB, $CheckpointKeep)
Write-Output ("Legacy backup dirs: {0}, {1} MB" -f $result.summary.legacyBackupDirCount, $result.summary.legacyBackupMB)
Write-Output ("Old config backups (>30d): {0} file(s), {1} MB" -f $result.summary.oldConfigBackupCount, $result.summary.oldConfigBackupMB)
Write-Output ''
Write-Output '=== checkpoint breakdown ==='
if (@($checkpointGroups).Count -gt 0) {
    $checkpointGroups | Sort-Object ReclaimMB -Descending | Format-Table Agent, Session, Count, SizeMB, ReclaimMB -AutoSize | Out-String | Write-Output
} else {
    Write-Output 'No checkpoint files found.'
}
Write-Output '=== top files ==='
$topFilesReport | Format-Table -AutoSize | Out-String | Write-Output
