@echo off
cd /d "%~dp0"
echo PocketPlay - Installation
call npm install --no-fund
if errorlevel 1 goto error
echo Fertig. Bitte jetzt Start.bat oeffnen.
pause
exit /b 0
:error
echo Installation fehlgeschlagen. Bitte den Fehler oben pruefen.
pause
exit /b 1
