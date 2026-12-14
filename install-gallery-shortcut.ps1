param([string]$DesktopDirectory = '')
$ErrorActionPreference = 'Stop'
if (-not $DesktopDirectory) {
    $DesktopDirectory = [Environment]::GetFolderPath([Environment+SpecialFolder]::DesktopDirectory)
}
$desktop = (Resolve-Path -LiteralPath $DesktopDirectory).ProviderPath
$page = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'index.html')).ProviderPath
$icon = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'gallery\workshop.ico')).ProviderPath
$link = Join-Path $desktop '拼豆工坊.lnk'
$description = '打开拼豆工坊的本地作品库，查找和下载高清图纸。'
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($link)
if ((Test-Path -LiteralPath $link) -and $shortcut.TargetPath -ne $page -and $shortcut.Description -ne $description) {
    throw "已有同名快捷方式指向其他位置，未覆盖 $link"
}
$shortcut.TargetPath = $page
$shortcut.Arguments = ''
$shortcut.WorkingDirectory = $PSScriptRoot
$shortcut.Description = $description
$shortcut.IconLocation = "$icon,0"
$shortcut.Save()
$check = $shell.CreateShortcut($link)
if ($check.TargetPath -ne $page -or ($check.IconLocation -replace ',\s*0$','') -ne $icon) {
    throw "快捷方式保存后与作品库或图标路径不一致 $link"
}
Write-Output $link
