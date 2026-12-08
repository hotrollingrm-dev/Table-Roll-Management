@echo off
rem Table Roll Management - creates "Table Roll" shortcuts on the Desktop and in the Start menu, with the app icon
setlocal
echo Installing Table Roll shortcut...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
 "$ErrorActionPreference='SilentlyContinue';" ^
 "$url='https://table-roll-management.vercel.app/#layout';" ^
 "$dir=Join-Path $env:LOCALAPPDATA 'TableRoll'; New-Item -ItemType Directory -Force -Path $dir | Out-Null;" ^
 "$ico=Join-Path $dir 'app.ico'; $local=Join-Path '%~dp0' 'app.ico';" ^
 "if(Test-Path $local){Copy-Item $local $ico -Force}else{try{Invoke-WebRequest -UseBasicParsing 'https://table-roll-management.vercel.app/icons/app.ico' -OutFile $ico}catch{}};" ^
 "$b=@((Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),(Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),(Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),(Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')) | Where-Object { Test-Path $_ } | Select-Object -First 1;" ^
 "$ws=New-Object -ComObject WScript.Shell;" ^
 "foreach($p in @([Environment]::GetFolderPath('Desktop'),(Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'))){" ^
 "  $s=$ws.CreateShortcut((Join-Path $p 'Table Roll.lnk'));" ^
 "  if($b){$s.TargetPath=$b; $s.Arguments='--app='+$url+' --start-maximized'}else{$s.TargetPath=(Join-Path $env:WINDIR 'explorer.exe'); $s.Arguments=$url};" ^
 "  if(Test-Path $ico){$s.IconLocation=$ico}; $s.Description='Table Roll Management'; $s.Save()" ^
 "};" ^
 "Write-Host 'Done: Table Roll shortcut is on the Desktop and in the Start menu.'"
echo.
pause
endlocal
