@echo off
cd /d "%~dp0"
if not exist node_modules\.bin\expo.cmd call Installation.bat
if not exist node_modules\.bin\expo.cmd exit /b 1
echo Mit der iPhone-Kamera scannen. Dieses Fenster offen lassen.
call node_modules\.bin\expo.cmd start --go
pause
