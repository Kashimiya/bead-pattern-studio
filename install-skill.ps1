param([string]$SkillsDirectory = '')
$ErrorActionPreference = 'Stop'
if (-not $SkillsDirectory) {
    $SkillsDirectory = if ($env:CODEX_HOME) { Join-Path $env:CODEX_HOME 'skills' } else { Join-Path $env:USERPROFILE '.codex\skills' }
}
$skillSource = Join-Path $PSScriptRoot 'skills\bead-patterns'
$skillTarget = Join-Path $SkillsDirectory 'bead-patterns'
if (-not (Test-Path -LiteralPath (Join-Path $skillSource 'SKILL.md'))) { throw '找不到 SKILL.md。请保留完整仓库目录。' }
New-Item -ItemType Directory -Path $SkillsDirectory -Force | Out-Null
if (Test-Path -LiteralPath $skillTarget) {
    $item = Get-Item -LiteralPath $skillTarget
    if ($item.LinkType -eq 'Junction' -and [IO.Path]::GetFullPath([string]$item.Target) -eq [IO.Path]::GetFullPath($skillSource)) {
        Write-Output "已安装：$skillTarget"
        exit 0
    }
    throw "目标已存在，未覆盖：$skillTarget"
}
New-Item -ItemType Junction -Path $skillTarget -Target $skillSource | Out-Null
Write-Output "已安装：$skillTarget -> $skillSource"
