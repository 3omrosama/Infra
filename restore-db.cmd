@echo off
setlocal
if not exist data\noc_infrastructure.sql (
  echo No database snapshot found at data\noc_infrastructure.sql
  exit /b 1
)
set /p "CONFIRM=This replaces the current database. Type RESTORE to continue:"
if /I not "%CONFIRM%"=="RESTORE" (
  echo Restore cancelled.
  exit /b 1
)
docker compose stop app >nul 2>nul
docker compose up -d postgres
if errorlevel 1 (
  echo Could not start PostgreSQL.
  exit /b 1
)
set READY=
for /L %%I in (1,1,45) do (
  if not defined READY (
    docker compose exec -T postgres pg_isready -U noc_user -d noc_infrastructure >nul 2>nul
    if not errorlevel 1 set READY=1
    if not defined READY timeout /t 1 /nobreak >nul
  )
)
if not defined READY (
  echo PostgreSQL did not become ready.
  exit /b 1
)
docker compose cp data/noc_infrastructure.sql postgres:/tmp/noc_infrastructure.sql
if errorlevel 1 (
  echo Could not copy the SQL snapshot into PostgreSQL.
  exit /b 1
)
docker compose exec -T postgres psql -q -U noc_user -d noc_infrastructure -v ON_ERROR_STOP=1 -f /tmp/noc_infrastructure.sql
if errorlevel 1 (
  echo Database restore failed.
  exit /b 1
)
echo Database restored. Run start.cmd to start the app.
