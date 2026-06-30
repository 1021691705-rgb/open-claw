#Requires -Version 5.1
param(
    [switch]$DryRun,
    [int]$MinAgeMinutes = 60,
    [switch]$RestartGateway
)

$ErrorActionPreference = "Stop"

$openclawRoot = Join-Path $env:USERPROFILE ".openclaw"
$agentsRoot = Join-Path $openclawRoot "agents"
$backupRoot = Join-Path $openclawRoot "backups\dreaming-session-cleanup"
$archiveRoot = Join-Path $openclawRoot "archive\dreaming-session-cleanup"
$logFile = Join-Path $openclawRoot "work\scripts\workspace-cleanup-dreaming.log"
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$cutoffMs = [DateTimeOffset]::Now.AddMinutes(-1 * $MinAgeMinutes).ToUnixTimeMilliseconds()

function Write-Log {
    param([string]$Message)
    $line = "{0} {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Message
    Write-Host $line

    $logDir = Split-Path -Parent $logFile
    if (-not (Test-Path -LiteralPath $logDir)) {
        New-Item -ItemType Directory -Path $logDir -Force | Out-Null
    }
    Add-Content -LiteralPath $logFile -Value $line -Encoding UTF8
}

Write-Log "=== Workspace cleanup: dreaming sessions started ==="
Write-Log "DryRun=$DryRun MinAgeMinutes=$MinAgeMinutes RestartGateway=$RestartGateway"
Write-Log "Only dreaming-narrative session keys are eligible."
Write-Log "DREAMS.md, MEMORY.md, and workspace memory artifacts are not touched."

if (-not (Test-Path -LiteralPath $agentsRoot)) {
    Write-Log "Agents root not found: $agentsRoot"
    exit 0
}

$nodeScript = @'
const fs = require('fs');
const path = require('path');

const args = JSON.parse(process.env.WORKSPACE_CLEANUP_DREAMING_ARGS);
const agentsRoot = args.agentsRoot;
const backupRoot = args.backupRoot;
const archiveRoot = args.archiveRoot;
const stamp = args.stamp;
const cutoffMs = args.cutoffMs;
const dryRun = args.dryRun;

function log(message) {
  console.log(message);
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function entryTimeMs(entry) {
  for (const name of ['updatedAt', 'createdAt', 'lastUpdatedAt', 'lastAccessedAt']) {
    const value = entry && entry[name];
    if (typeof value === 'number') return value;
    if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value);
  }
  return 0;
}

function archiveIfExists(file, agentName) {
  if (!file || !fs.existsSync(file)) return 0;

  const targetDir = path.join(archiveRoot, agentName);
  const target = path.join(targetDir, `${path.basename(file)}.${stamp}`);
  if (dryRun) {
    log(`  DRY-RUN archive: ${file} -> ${target}`);
  } else {
    ensureDir(targetDir);
    fs.renameSync(file, target);
    log(`  archived: ${file} -> ${target}`);
  }
  return 1;
}

function isDreamingNarrativeKey(key) {
  return key.includes(':dreaming-narrative-') || key.startsWith('dreaming-narrative-');
}

function resolveSessionFile(file, sessionsDir) {
  if (!file) return null;
  if (path.isAbsolute(file)) return file;
  return path.resolve(sessionsDir, file);
}

let touchedStores = 0;
let totalEntries = 0;
let totalFiles = 0;

for (const agentName of fs.readdirSync(agentsRoot)) {
  const agentDir = path.join(agentsRoot, agentName);
  if (!fs.statSync(agentDir).isDirectory()) continue;

  const sessionsDir = path.join(agentDir, 'sessions');
  const sessionsFile = path.join(sessionsDir, 'sessions.json');
  if (!fs.existsSync(sessionsFile)) continue;

  const raw = fs.readFileSync(sessionsFile, 'utf8').replace(/^\uFEFF/, '');
  const store = JSON.parse(raw);
  const keys = Object.keys(store).filter(isDreamingNarrativeKey);
  if (!keys.length) {
    log(`Agent '${agentName}': no dreaming narrative session entries.`);
    continue;
  }

  const eligible = [];
  for (const key of keys) {
    const t = entryTimeMs(store[key]);
    if (!t || t <= cutoffMs) eligible.push(key);
    else log(`Agent '${agentName}': skip active/recent entry ${key}`);
  }

  if (!eligible.length) {
    log(`Agent '${agentName}': ${keys.length} dreaming entries found, none older than the safety window.`);
    continue;
  }

  touchedStores += 1;
  log(`Agent '${agentName}': removing ${eligible.length} old dreaming entries out of ${keys.length}.`);

  if (!dryRun) {
    ensureDir(backupRoot);
    const backupFile = path.join(backupRoot, `${agentName}.sessions.json.${stamp}.bak`);
    fs.copyFileSync(sessionsFile, backupFile);
    log(`  backup: ${backupFile}`);
  }

  for (const key of eligible) {
    const entry = store[key] || {};
    totalEntries += 1;
    log(`  remove entry: ${key}`);

    const candidates = new Set();
    if (entry.sessionFile) candidates.add(resolveSessionFile(entry.sessionFile, sessionsDir));
    if (entry.sessionId) {
      for (const suffix of ['.jsonl', '.trajectory.jsonl', '.trajectory-path.json']) {
        candidates.add(path.join(sessionsDir, `${entry.sessionId}${suffix}`));
      }
    }

    for (const file of candidates) totalFiles += archiveIfExists(file, agentName);
    if (!dryRun) delete store[key];
  }

  if (!dryRun) {
    fs.writeFileSync(sessionsFile, JSON.stringify(store, null, 2), 'utf8');
  }
}

log(`Summary: stores touched=${touchedStores} entries removed=${totalEntries} temp files archived=${totalFiles}`);
'@

$tempNodeScript = Join-Path $env:TEMP ("workspace-cleanup-dreaming-{0}.js" -f $stamp)
Set-Content -LiteralPath $tempNodeScript -Value $nodeScript -Encoding UTF8

$argsForNode = @{
    agentsRoot = $agentsRoot
    backupRoot = $backupRoot
    archiveRoot = $archiveRoot
    stamp = $stamp
    cutoffMs = $cutoffMs
    dryRun = [bool]$DryRun
} | ConvertTo-Json -Compress

$env:WORKSPACE_CLEANUP_DREAMING_ARGS = $argsForNode
try {
    & node $tempNodeScript 2>&1 | ForEach-Object { Write-Log "$_" }
} finally {
    Remove-Item Env:\WORKSPACE_CLEANUP_DREAMING_ARGS -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $tempNodeScript -Force -ErrorAction SilentlyContinue
}

if ($RestartGateway -and -not $DryRun) {
    Write-Log "Restarting OpenClaw gateway..."
    openclaw gateway restart 2>&1 | ForEach-Object { Write-Log "  $_" }
}

Write-Log "=== Workspace cleanup: dreaming sessions finished ==="
