#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

if [ ! -f compose.yaml ]; then
  echo "Expected a Compose stack in compose.yaml" >&2
  exit 1
fi

project="signal-qua22-test-$(date +%s)-$$"
export SIGNAL_API_PORT=0 SIGNAL_POSTGRES_PORT=0 SIGNAL_MONGO_PORT=0

compose() {
  if docker compose version >/dev/null 2>&1; then
    docker compose -p "$project" -f compose.yaml "$@"
  else
    docker-compose -p "$project" -f compose.yaml "$@"
  fi
}

cleanup() {
  compose down --volumes --remove-orphans --rmi local
}
trap cleanup EXIT

compose up --build --detach --wait
curl --fail --silent --show-error --max-time 10 "http://$(compose port api 3000)/health" >/dev/null
compose exec -T api node --input-type=module -e '
  import assert from "node:assert/strict";
  import { PrismaPg } from "@prisma/adapter-pg";
  import { PrismaClient } from "@prisma/client";

  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  try {
    assert.equal(await prisma.setupStatus.count(), 0);
  } finally {
    await prisma.$disconnect();
  }
'

compose exec -T api npm run db:reset
compose exec -T api npm run db:reset
compose exec -T api npm run db:seed
compose exec -T api node --input-type=module -e '
  import assert from "node:assert/strict";
  import { PrismaPg } from "@prisma/adapter-pg";
  import { PrismaClient } from "@prisma/client";

  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  try {
    assert.deepEqual(await prisma.setupStatus.findMany(), [{ id: 1, status: "ready" }]);
  } finally {
    await prisma.$disconnect();
  }
'

compose exec -T api node --input-type=module -e '
  import net from "node:net";
  import assert from "node:assert/strict";

  const response = await fetch("http://127.0.0.1:3000/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });

  for (const name of ["DATABASE_URL", "MONGODB_URI"]) {
    assert.ok(process.env[name], `${name} is missing`);
    const url = new URL(process.env[name]);
    await new Promise((resolve, reject) => {
      const socket = net.createConnection({ host: url.hostname, port: Number(url.port) });
      socket.setTimeout(5000, () => socket.destroy(new Error(`Timed out connecting to ${name}`)));
      socket.on("connect", () => { socket.end(); resolve(); });
      socket.on("error", reject);
    });
  }
'

database_url=$(compose exec -T api node -p 'process.env.DATABASE_URL')
mongodb_uri=$(compose exec -T api node -p 'process.env.MONGODB_URI')

compose exec -T postgres psql "$database_url" -v ON_ERROR_STOP=1 \
  -c "CREATE TABLE persistence_test (value text NOT NULL); INSERT INTO persistence_test VALUES ('persisted');"
compose exec -T mongo mongosh --quiet "$mongodb_uri" \
  --eval 'db.getSiblingDB("signal").persistence_test.insertOne({value: "persisted"})'

compose restart postgres mongo
compose up --detach --wait
compose exec -T postgres psql "$database_url" -v ON_ERROR_STOP=1 -tAc \
  "SELECT value FROM persistence_test" | grep -qx persisted
compose exec -T mongo mongosh --quiet "$mongodb_uri" \
  --eval 'if (db.getSiblingDB("signal").persistence_test.countDocuments({value: "persisted"}) !== 1) quit(1)'

echo "Compose integration checks passed"
