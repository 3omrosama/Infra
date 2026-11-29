@echo off
setlocal
docker compose up --build -d
if errorlevel 1 (
  echo Failed to start the app and PostgreSQL. Check that Docker Desktop is running.
  exit /b 1
)
echo The app is ready at http://localhost:3000
