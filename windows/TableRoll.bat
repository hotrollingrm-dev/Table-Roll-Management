@echo off
rem Table Roll Management - opens the app in its own window (Edge or Chrome app mode)
setlocal
set "URL=https://table-roll-management.vercel.app/#layout"
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if exist "%EDGE%" goto edge
if exist "%CHROME%" goto chrome
start "" "%URL%"
goto end
:edge
start "" "%EDGE%" --app="%URL%" --start-maximized
goto end
:chrome
start "" "%CHROME%" --app="%URL%" --start-maximized
:end
endlocal
