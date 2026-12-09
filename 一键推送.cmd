@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\publish.ps1"
set "result=%errorlevel%"
if not "%result%"=="0" echo Publish stopped. See the error above, then retry.
pause
exit /b %result%
