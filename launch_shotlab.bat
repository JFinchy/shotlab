@echo off
setlocal EnableExtensions

set "APP=%~dp0"
set "DO_UPDATE=0"
set "CONSOLE_MODE=0"

for %%A in (%*) do (
    if /I "%%~A"=="--update" set "DO_UPDATE=1"
    if /I "%%~A"=="--console" set "CONSOLE_MODE=1"
)

where node >nul 2>&1
if errorlevel 1 (
    echo [ShotLab] Node.js 20+ is required. Download LTS from https://nodejs.org/
    if not defined SHOTLAB_HIDDEN pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ShotLab] npm was not found in PATH. Reinstall Node.js 20+ LTS from https://nodejs.org/
    if not defined SHOTLAB_HIDDEN pause
    exit /b 1
)

set "NODE_MAJOR=0"
for /f "delims=v." %%v in ('node -v') do set "NODE_MAJOR=%%v"
if %NODE_MAJOR% LSS 20 (
    echo [ShotLab] Node.js 20+ is required ^(found v%NODE_MAJOR%^). Download LTS from https://nodejs.org/
    if not defined SHOTLAB_HIDDEN pause
    exit /b 1
)

pushd "%APP%"
if errorlevel 1 (
    echo [ShotLab] Could not open directory "%APP%".
    if not defined SHOTLAB_HIDDEN pause
    exit /b 1
)

if "%DO_UPDATE%"=="1" (
    where git >nul 2>&1
    if not errorlevel 1 (
        git rev-parse --is-inside-work-tree >nul 2>&1
        if not errorlevel 1 (
            echo [ShotLab] Checking GitHub main for updates...
            set "GIT_TERMINAL_PROMPT=0"
            set "HAS_DIRTY="
            for /f "delims=" %%D in ('git status --porcelain --untracked-files=no 2^>nul') do set "HAS_DIRTY=1"
            if defined HAS_DIRTY (
                echo [ShotLab] Local tracked edits detected; skipping auto-pull.
            ) else (
                git pull --ff-only origin main
            )
        )
    )
)

if not exist "node_modules\electron\dist\electron.exe" (
    echo [ShotLab] Installing ShotLab dependencies...
    call npm install --no-audit --no-fund
    if errorlevel 1 (
        echo [ShotLab] npm install failed.
        popd
        if not defined SHOTLAB_HIDDEN pause
        exit /b 1
    )
)

if not exist "node_modules\electron\dist\electron.exe" (
    echo [ShotLab] Downloading the Electron runtime...
    rem npm 11+ skips install scripts, and on Node 26 electron's own unzip stops early; this falls back to the cached zip.
    node "tools\ensure_electron.js"
)

if not exist "node_modules\electron\dist\electron.exe" (
    echo [ShotLab] ERROR: Electron binary missing. Check internet/disk space and rerun.
    popd
    if not defined SHOTLAB_HIDDEN pause
    exit /b 1
)

if not defined SHOTLAB_COMPANION_ROOT (
    if exist "..\simwatch.py" (
        for %%I in ("%~dp0..") do set "SHOTLAB_COMPANION_ROOT=%%~fI"
    ) else if exist "..\sim-watch\simwatch.py" (
        for %%I in ("%~dp0..\sim-watch") do set "SHOTLAB_COMPANION_ROOT=%%~fI"
    ) else if exist "..\SimWatch\simwatch.py" (
        for %%I in ("%~dp0..\SimWatch") do set "SHOTLAB_COMPANION_ROOT=%%~fI"
    )
)

if "%CONSOLE_MODE%"=="1" (
    echo [ShotLab] Launching ShotLab Desktop ^(console mode^)...
    "node_modules\electron\dist\electron.exe" . --console
    set "EXIT_CODE=%ERRORLEVEL%"
    popd
    if not "%EXIT_CODE%"=="0" if not defined SHOTLAB_HIDDEN pause
    endlocal & exit /b %EXIT_CODE%
)

start "ShotLab" /D "%CD%" "node_modules\electron\dist\electron.exe" .
popd
endlocal & exit /b 0
