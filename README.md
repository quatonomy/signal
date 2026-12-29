# signal

## Local frontend and API development

With Node.js 22.12+ or 24+ installed, start the API:

```sh
# From the repository root:
docker compose up -d postgres
cd api
npm ci
export DATABASE_URL=postgresql://signal:signal@localhost:5432/signal
npm run db:migrate
npm run dev
```

In another terminal, start the frontend from the repository root:

```sh
cd client
npm ci
npm run dev
```

Open the address printed by Vite (normally http://localhost:5173/). The API
remains available separately at http://localhost:3000/health; the client shell
does not yet call it. The API also exposes:

| Method | Path | Request body |
| --- | --- | --- |
| `POST` | `/services` | `{"name":"Payments","description":"Payment processing"}` (`description` is optional) |
| `GET` | `/services` | — |
| `GET` | `/services/:id` | — |
| `POST` | `/engineers` | `{"name":"Ada Lovelace","email":"ada@example.com"}` |
| `GET` | `/engineers` | — |
| `GET` | `/engineers/:id` | — |
| `POST` | `/incidents` | `{"title":"Payments down","serviceId":"<uuid>","severity":"high","status":"open"}` |
| `GET` | `/incidents/:id` | — |
| `PATCH` | `/incidents/:id` | `{"engineerId":"<uuid>","status":"investigating"}` |

Create requests return `201`; invalid input returns `400`, duplicate service
names or engineer emails return `409`, and unknown IDs return `404`. IDs are
UUIDs. Engineer emails are trimmed and normalized to lowercase.

`POST /incidents` requires `title`, `serviceId`, `severity`
and `status`; `description` and `engineerId` may be omitted or null.
`PATCH /incidents/:id` accepts one or more of those fields. Severity values are
`low`, `medium`, `high`, and `critical`; status values are `open`,
`investigating`, and `resolved`. Referenced services and engineers must exist.

Run `npm test` and `npm run build` in `client` to check the shell and create a
production build. In `api/`, run `npm test` for validation and CRUD route unit
tests or `npm run test:integration` for those unit tests plus the isolated
PostgreSQL-backed API and Compose integration checks.

### Bruno regression tests

Start the local stack, then open `api/bruno/` as a collection in Bruno, select
the `local` environment and run the collection. Run a whole folder or the whole
collection, because later requests use IDs saved by earlier ones. Each run adds
uniquely named `Regression` records to the local database; the API has no delete
endpoints to remove them.

## Local development with Docker

Install Docker Engine and Docker Compose 2.20 or newer, then run from the
repository root:

```sh
docker compose up -d --build
```

If using the standalone Compose binary, replace `docker compose` with
`docker-compose` in these commands.

The default Compose project name remains `signal`, preserving its existing
volumes after the move. Use `docker compose -p <name>` consistently to isolate
another checkout; a different project name uses different volumes.

The client is available at http://localhost:8080/ and the API at
http://localhost:3000/health. PostgreSQL and MongoDB are available on localhost
ports 5432 and 27017 respectively. Override these with `SIGNAL_CLIENT_PORT`,
`SIGNAL_API_PORT`, `SIGNAL_POSTGRES_PORT`, or `SIGNAL_MONGO_PORT` if needed.
The API container applies committed Prisma migrations before starting. If a
migration fails, the API does not start and the error is available in the
container logs. The setup-only `SetupStatus` table confirms that migrations
ran; it is not application data. The client does not yet call the API.

The database credentials (`signal` / `signal`) are for local development only.
Both databases use named volumes; `docker compose down` preserves their data,
whereas `docker compose down --volumes` deletes it. Re-run
`docker compose up -d --build` after changing client or API code. The client
image serves the production build, not the Vite development server.

Run database commands inside the API container so they use the Compose
PostgreSQL hostname:

```sh
docker compose exec api npm run db:migrate
docker compose exec api npm run db:seed
docker compose exec api npm run db:reset
```

`db:seed` is repeatable. `db:reset` drops the local database schema, reapplies
all migrations, and runs the seed; it deletes existing PostgreSQL data.

The API stack can also be run on its own from `api/`. From the repository root,
run `sh tests/compose.integration.sh` to check the combined stack or
`sh api/tests/compose.integration.sh` to check API connectivity and database
persistence. Both tests remove their own test containers, volumes and locally
built images.
