#Requires -Version 5.1
param(
    [int]$Keep = 3,
    [string]$AgentId,
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$root = Join-Path $env:USERPROFILE '.openclaw'
$searchRoot = if ($AgentId) { Join-Path $root "agents\$AgentId" } else { Join-Path $root 'agents' }

if (-not (Test-Path $searchRoot)) {
    throw "Agent path not found: $searchRoot"
}

$checkpointFiles = Get-ChildItem $searchRoot -Filter '*.checkpoint.*' -File -Recurse -ErrorAction SilentlyContinue
$checkpointSeed = foreach ($file in $checkpointFiles) {
    if ($file.Name -match '^(?<session>[0-9a-f-]{36})\.checkpoint\.') {
        $sessionId = $matches.session
    } else {
        $sessionId = 'unknown'
    }
    $agent = ($file.FullName -split '\\agents\\')[1].Split('\\')[0]
    [PSCustomObject]@{ Agent = $agent; SessionId = $sessionId; File = $file }
}

$plans = @($checkpointSeed) | Group-Object Agent, SessionId | ForEach-Object {
    $sorted = $_.Group.File | Sort-Object LastWriteTime -Descending
    $delete = @($sorted | Select-Object -Skip $Keep)
    [PSCustomObject]@{
        Agent = $_.Group[0].Agent
        Session = if ($_.Group[0].SessionId -eq 'unknown') { 'unknown' } else { $_.Group[0].SessionId.Substring(0,8) }
        Total = $sorted.Count
        Keep = [Math]::Min($Keep, $sorted.Count)
        Delete = $delete.Count
        ReclaimMB = [math]::Round((($delete | Measure-Object Length -Sum).Sum) / 1MB, 2)
        DeleteFiles = $delete
    }
}

Write-Output '=== checkpoint cleanup plan ==='
if (@($plans).Count -eq 0) {
    Write-Output 'No checkpoint files found.'
    exit 0
}

$plans | Sort-Object ReclaimMB -Descending | Select-Object Agent, Session, Total, Keep, Delete, ReclaimMB | Format-Table -AutoSize | Out-String | Write-Output
$totalDelete = ($plans | Measure-Object Delete -Sum).Sum
$totalMB = [math]::Round((($plans | Measure-Object ReclaimMB -Sum).Sum), 2)
Write-Output ("Total checkpoints to delete: {0}, reclaim: {1} MB" -f $totalDelete, $totalMB)

if ($DryRun) {
    Write-Output 'Dry run only. No files deleted.'
    exit 0
}

foreach ($plan in $plans) {
    foreach ($file in $plan.DeleteFiles) {
        Remove-Item $file.FullName -Force
    }
}

Write-Output ("Deleted {0} checkpoint file(s), freed {1} MB" -f $totalDelete, $totalMB)
