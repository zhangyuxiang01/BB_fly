#Requires -Version 5.1
<#
.SYNOPSIS
    安装「仿生扑翼蝴蝶工程级 Skill（biomimetic-butterfly-engineering）」到本机 Skill 目录。
.DESCRIPTION
    从当前仓库的 skills/biomimetic-butterfly-engineering 复制到目标目录（默认 WorkBuddy）。
    可用参数 -Target 指定：
      - workbuddy (默认): ~/.workbuddy/skills/biomimetic-butterfly-engineering
      - claude          : ~/.claude/skills/biomimetic-butterfly-engineering
      - codex           : ~/.codex/skills/biomimetic-butterfly-engineering
      - local           : ./.agents/skills/biomimetic-butterfly-engineering
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File skills/biomimetic-butterfly-engineering/scripts/install.ps1
    powershell -ExecutionPolicy Bypass -File skills/biomimetic-butterfly-engineering/scripts/install.ps1 -Target claude
#>
param(
    [ValidateSet("workbuddy", "claude", "codex", "local")]
    [string]$Target = "workbuddy"
)

$ErrorActionPreference = "Stop"
$Source = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

switch ($Target) {
    "claude"    { $Dest = Join-Path $HOME ".claude\skills\biomimetic-butterfly-engineering" }
    "codex"     { $Dest = Join-Path $HOME ".codex\skills\biomimetic-butterfly-engineering" }
    "local"     { $Dest = Join-Path (Get-Location) ".agents\skills\biomimetic-butterfly-engineering" }
    default     { $Dest = Join-Path $HOME ".workbuddy\skills\biomimetic-butterfly-engineering" }
}

if (-not (Test-Path -LiteralPath $Source)) {
    throw "未找到 Skill 源目录：$Source"
}
$Parent = Split-Path -Parent $Dest
if (-not (Test-Path -LiteralPath $Parent)) {
    New-Item -ItemType Directory -Path $Parent -Force | Out-Null
}

Write-Host "[安装] 复制 Skill 到：$Dest" -ForegroundColor Cyan
if (Test-Path -LiteralPath $Dest) { Remove-Item -LiteralPath $Dest -Recurse -Force }
Copy-Item -LiteralPath $Source -Destination $Dest -Recurse -Force

Write-Host ""
Write-Host "[完成] Skill 已就绪：$Dest" -ForegroundColor Green
Write-Host "核心入口：$(Join-Path $Dest 'SKILL.md')"
Write-Host "自检命令：python `"$(Join-Path $Dest 'tools\audit_all.py')`" --root `"$PWD`""
