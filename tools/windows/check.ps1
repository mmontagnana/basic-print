# Prints the samples with the packaged extension in a VS Code of its own, on
# Windows, then renders each page in Edge. Run by .github/workflows/windows.yml.
# Usage: tools/windows/check.ps1 <package.vsix> <folder for the results>
param([string]$Vsix, [string]$Out)
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path "$PSScriptRoot\..\..").Path
$work = Join-Path $env:RUNNER_TEMP 'bp'
New-Item -ItemType Directory -Force $work, $Out | Out-Null
$Out = (Resolve-Path $Out).Path

$ProgressPreference = 'SilentlyContinue' # drawing it slows the download
Invoke-WebRequest 'https://update.code.visualstudio.com/latest/win32-x64-archive/stable' -OutFile "$work\vscode.zip"
New-Item -ItemType Directory "$work\vscode" | Out-Null
tar -xf "$work\vscode.zip" -C "$work\vscode" # much faster than Expand-Archive

# A folder with a space and an accent, as a user's may have, and a file changed
# since its commit. The samples come with Windows' line ends from the checkout.
$ws = "$work\Prova stampe perché"
Copy-Item -Recurse "$repo\samples" $ws
Set-Content "$ws\changed.md" "# Title`r`n`r`nOne line.`r`nAnother line." -Encoding utf8
git -C $ws init -q
git -C $ws add changed.md
git -C $ws -c user.name=check -c user.email=check@example.invalid commit -qm start
Set-Content "$ws\changed.md" "# Title`r`n`r`nOne line, changed.`r`nAnother line." -Encoding utf8
Copy-Item "$repo\samples\code.ts" "$work\outside.ts"

New-Item -ItemType Directory -Force "$work\user\User" | Out-Null
Set-Content "$work\user\User\settings.json" '{ "workbench.startupEditor": "none", "security.workspace.trust.enabled": false, "telemetry.telemetryLevel": "off", "update.mode": "none" }'
& "$work\vscode\bin\code.cmd" --user-data-dir "$work\user" --extensions-dir "$work\extensions" --install-extension $Vsix --force
if ($LASTEXITCODE) { throw 'The package was not installed.' }

$env:BP_OUT = $Out
$env:BP_OUTSIDE = "$work\outside.ts"
New-Item -ItemType Directory -Force "$work\Nicolò Rossi" | Out-Null
$env:BP_PDF = "$work\Nicolò Rossi\100%, a & b.pdf"
Copy-Item "$repo\tools\windows\sample.pdf" $env:BP_PDF
$arguments = @('--user-data-dir', "`"$work\user`"", '--extensions-dir', "`"$work\extensions`"",
	"--extensionDevelopmentPath=`"$repo\tools\windows`"", "--extensionTestsPath=`"$repo\tools\windows\print.js`"", "`"$ws`"")
# As on an Italian PC, for a user with a space and an accent in the name.
if ($env:GITHUB_ACTIONS) { Set-ItemProperty 'HKCU:\Control Panel\International' LocaleName 'it-IT' }
$env:TEMP = $env:TMP = (New-Item -ItemType Directory -Force "$work\Nicolò Rossi\Temp").FullName
# The default browser Chrome, .html files left to Edge: the page must go to Chrome.
if ($env:GITHUB_ACTIONS) {
	$choice = 'HKCU:\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https'
	Get-ChildItem $choice -Recurse -ErrorAction SilentlyContinue | Out-String | Write-Host
	New-Item -Force "$choice\UserChoice" | Out-Null
	Set-ItemProperty "$choice\UserChoice" ProgId 'ChromeHTML'
	Write-Host "Chrome's command: $((Get-Item 'Registry::HKEY_CLASSES_ROOT\ChromeHTML\shell\open\command').GetValue(''))"
}
$code = Start-Process "$work\vscode\Code.exe" $arguments -PassThru
if (-not $code.WaitForExit(3 * 60 * 1000)) { $code.Kill($true); Write-Host '::error::VS Code did not finish.' }

Get-Content "$Out\printed.json"
python "$repo\tools\windows\pages.py" $Out
exit $LASTEXITCODE
