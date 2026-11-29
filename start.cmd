@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0prepare-scan-networks.ps1"
if errorlevel 1 echo Could not detect the active LAN. ESXi network scan may be unavailable.
docker compose up --build -d
if errorlevel 1 (
  echo Failed to start the app and PostgreSQL. Check that Docker Desktop is running.
  exit /b 1
)
echo The app is ready at http://localhost:3000
