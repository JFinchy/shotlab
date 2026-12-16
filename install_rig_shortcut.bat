@echo off
setlocal EnableExtensions

set "SL_DIR=%~dp0"
set "SL_LAUNCHER=%~dp0launch_shotlab.vbs"
set "SL_ICON=%~dp0assets\icon.ico"
rem Must equal APP_USER_MODEL_ID in windowPolicy.js (main.js passes it to app.setAppUserModelId); tests/taskbar_identity.test.js enforces it.
set "SL_AUMID=com.simwatch.shotlab"
set "SL_AUMID_PS=%~dp0tools\set_shortcut_aumid.ps1"

where node >nul 2>&1
if errorlevel 1 (
    echo [ShotLab] Node.js 20+ is required. Download LTS from https://nodejs.org/
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ShotLab] npm was not found in PATH. Reinstall Node.js 20+ LTS from https://nodejs.org/
    pause
    exit /b 1
)

pushd "%SL_DIR%"
if errorlevel 1 (
    echo [ShotLab] Could not open directory "%SL_DIR%".
    pause
    exit /b 1
)

if not exist "node_modules\electron\dist\electron.exe" (
    echo [ShotLab] Installing Electron dependencies...
    call npm install --no-audit --no-fund
    if errorlevel 1 (
        echo [ShotLab] npm install failed.
        popd
        pause
        exit /b 1
    )
)

if not exist "node_modules\electron\dist\electron.exe" (
    echo [ShotLab] Downloading the Electron runtime...
    rem npm 11+ skips install scripts, and on Node 26 electron's own unzip stops early; this falls back to the cached zip.
    node "tools\ensure_electron.js"
)

if not exist "node_modules\electron\dist\electron.exe" (
    echo [ShotLab] ERROR: Electron binary did not install.
    popd
    pause
    exit /b 1
)

set "PS=$ErrorActionPreference='Stop';"
set "PS=%PS% $w=New-Object -ComObject WScript.Shell;"
set "PS=%PS% $targets=@([Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Programs'));"
set "PS=%PS% foreach($dir in $targets){"
set "PS=%PS%   if($dir -and (Test-Path $dir)){"
set "PS=%PS%     $lnk=Join-Path $dir 'ShotLab.lnk';"
set "PS=%PS%     $s=$w.CreateShortcut($lnk);"
set "PS=%PS%     $s.TargetPath=Join-Path $env:SystemRoot 'System32\wscript.exe';"
set "PS=%PS%     $s.Arguments=[string][char]34+$env:SL_LAUNCHER+[char]34;"
set "PS=%PS%     $s.WorkingDirectory=$env:SL_DIR;"
set "PS=%PS%     if(Test-Path $env:SL_ICON){$s.IconLocation=$env:SL_ICON};"
set "PS=%PS%     $s.WindowStyle=7;"
set "PS=%PS%     $s.Description='Launch ShotLab Telemetry OS';"
set "PS=%PS%     $s.Save();"
set "PS=%PS%     & powershell -NoProfile -ExecutionPolicy Bypass -File $env:SL_AUMID_PS -Path $lnk -AppId $env:SL_AUMID;"
set "PS=%PS%     Write-Host ('Created shortcut: ' + $lnk);"
set "PS=%PS%   }"
set "PS=%PS% }"

powershell -NoProfile -ExecutionPolicy Bypass -Command "%PS%"
if errorlevel 1 (
    echo [ShotLab] ERROR: Could not create Desktop/Start Menu shortcuts.
    popd
    pause
    exit /b 1
)

popd
echo.
echo [ShotLab] Rig setup complete!
echo   - Double-click the "ShotLab" shortcut on your Desktop or Start Menu to launch.
echo   - If an old ShotLab/Electron icon is pinned to the taskbar, unpin it and pin ShotLab again from the Start Menu.
echo   - Whenever new commits are pushed to GitHub main, click "Update" in ShotLab's topbar
echo     to pull and restart automatically (your data\ database and settings are never touched).
pause
endlocal & exit /b 0
