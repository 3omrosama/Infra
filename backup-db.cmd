@echo off
setlocal
if not exist data mkdir data
docker compose exec -T postgres sh -c "pg_dump -U noc_user -d noc_infrastructure --clean --if-exists --no-owner --no-privileges > /tmp/noc_infrastructure.sql"
if errorlevel 1 (
  echo Could not export the database. Start it first with start.cmd.
  exit /b 1
)
docker compose cp postgres:/tmp/noc_infrastructure.sql data/noc_infrastructure.sql
if errorlevel 1 (
  echo Could not copy the SQL backup into the project folder.
  exit /b 1
)
echo Database snapshot saved in data/noc_infrastructure.sql
