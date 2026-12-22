# signal

## Local frontend and API development

With Node.js 22.12+ or 24+ installed, start the API:

```sh
cd api
npm ci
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
does not yet call it. Run `npm test` and `npm run build` in `client` to check
the shell and create a production build.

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
The API container receives `DATABASE_URL` and `MONGODB_URI` using Compose
service hostnames; application database clients are not yet implemented, and
the client does not yet call the API.

The database credentials (`signal` / `signal`) are for local development only.
Both databases use named volumes; `docker compose down` preserves their data,
whereas `docker compose down --volumes` deletes it. Re-run
`docker compose up -d --build` after changing client or API code. The client
image serves the production build, not the Vite development server.

The API stack can also be run on its own from `api/`. From the repository root,
run `sh tests/compose.integration.sh` to check the combined stack or
`sh api/tests/compose.integration.sh` to check API connectivity and database
persistence. Both tests remove their own test containers, volumes and locally
built images.