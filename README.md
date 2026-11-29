# NOC Infrastructure Manager

The app, PostgreSQL service, Prisma schema, and database migrations are managed from this project.

## Start the whole app

With Docker Desktop running, double-click `start.cmd`, or run:

```powershell
./start.cmd
```

Open <http://localhost:3000>. To stop the app and database without deleting data, run:

Double-click `stop.cmd` to stop the app and database without deleting data.

PostgreSQL uses the Docker volume `inmyhome_postgres_data`, which keeps the same database when this folder is moved on the same computer. The Compose project name is fixed as `inmyhome`, so it does not depend on the folder name.

Docker Desktop on this computer cannot mount the `G:` drive into Linux containers, so the live PostgreSQL files remain in that Docker volume. The project-local SQL snapshot is the portable copy for moving the database to another computer.

## Develop with live source files

Start only PostgreSQL with `docker compose up -d postgres`, then run `npm install` once and `npm run dev`. The local `.env` file connects the app to PostgreSQL on `localhost:5432`.

## Carry the database with the project

The PostgreSQL data files themselves stay in Docker's managed volume. To carry the database to another computer, export a portable SQL snapshot while PostgreSQL is running:

Double-click `backup-db.cmd` while the app is running.

This writes `data/noc_infrastructure.sql` beside the project. On the destination computer, copy the project folder together with `.env` and that SQL file, start Docker Desktop, then run:

Run `restore-db.cmd` in a terminal. It asks for the word `RESTORE` before replacing the database.

Keep `.env` with the project when moving it: its credential encryption key is needed to read saved infrastructure credentials. `.env` and database snapshots are excluded from Git because they can contain sensitive configuration.

The database login for local development is configured in `.env.example`. Change the sample password and secrets before using this setup beyond local development.
