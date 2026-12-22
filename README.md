# signal

## Local development with Docker

Install Docker Engine and Docker Compose, then run:

```sh
docker compose up --build
```

If using the standalone Compose binary, replace `docker compose` with
`docker-compose` in these commands.

The API is available at http://localhost:3000/health. PostgreSQL and MongoDB
are available on localhost ports 5432 and 27017 respectively. Override these
with `SIGNAL_API_PORT`, `SIGNAL_POSTGRES_PORT`, or `SIGNAL_MONGO_PORT` if needed.
The API container applies committed Prisma migrations before starting. If a
migration fails, the API does not start and the error is available in the
container logs. The setup-only `SetupStatus` table confirms that migrations
ran; it is not application data.

The database credentials (`signal` / `signal`) are for local development only.
Both databases use named volumes; `docker compose down` preserves their data,
whereas `docker compose down --volumes` deletes it. Rebuild the API image after
changing application code.

Run database commands inside the API container so they use the Compose
PostgreSQL hostname:

```sh
docker compose exec api npm run db:migrate
docker compose exec api npm run db:seed
docker compose exec api npm run db:reset
```

`db:seed` is repeatable. `db:reset` drops the local database schema, reapplies
all migrations, and runs the seed; it deletes existing PostgreSQL data.

To run the isolated connectivity and persistence check, use
`sh tests/compose.integration.sh`. It removes its own test containers, volumes,
and locally built API image.