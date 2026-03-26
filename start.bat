@echo off
setlocal
cd /d "%~dp0"

set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if exist "%EDGE%" (
  start "" "%EDGE%" --new-window "file:///%~dp0OPEN_ME.html"
  goto :eof
)

set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if exist "%CHROME%" (
  start "" "%CHROME%" --new-window "file:///%~dp0OPEN_ME.html"
  goto :eof
)

start "" "%~dp0OPEN_ME.html"
