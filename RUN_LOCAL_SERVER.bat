@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if %errorlevel%==0 (
  start "" py -m http.server 8080
  timeout /t 2 >nul
  start "" http://localhost:8080/OPEN_ME.html
  goto :eof
)

where python >nul 2>nul
if %errorlevel%==0 (
  start "" python -m http.server 8080
  timeout /t 2 >nul
  start "" http://localhost:8080/OPEN_ME.html
  goto :eof
)

echo Не е намерен Python. Стартирайте start.bat.
pause
