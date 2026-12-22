#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

project="signal-stack-test-$(date +%s)-$$"
export SIGNAL_CLIENT_PORT=0 SIGNAL_API_PORT=0 SIGNAL_POSTGRES_PORT=0 SIGNAL_MONGO_PORT=0

# Before a root stack exists, check the existing API stack for the required services.
compose_file=compose.yaml
if [ ! -f "$compose_file" ]; then
  compose_file=api/compose.yaml
fi

compose() {
  if docker compose version >/dev/null 2>&1; then
    docker compose -p "$project" -f "$compose_file" "$@"
  else
    docker-compose -p "$project" -f "$compose_file" "$@"
  fi
}

services=$(compose config --services)
for service in client api postgres mongo; do
  if ! printf '%s\n' "$services" | grep -qx "$service"; then
    echo "Expected the stack to include the $service service" >&2
    exit 1
  fi
done

cleanup() {
  compose down --volumes --remove-orphans --rmi local
}
trap cleanup EXIT

compose up --build --detach --wait
client_url="http://$(compose port client 80)"
html=$(curl --fail --silent --show-error --max-time 10 "$client_url/")
printf '%s\n' "$html" | grep -q '<title>Signal</title>'
asset=$(printf '%s\n' "$html" | sed -n 's/.*src="\(\/assets\/[^"]*\.js\)".*/\1/p')
if [ -z "$asset" ]; then
  echo "Expected the client to serve a production JavaScript bundle" >&2
  exit 1
fi
curl --fail --silent --show-error --max-time 10 "$client_url$asset" >/dev/null
curl --fail --silent --show-error --max-time 10 \
  "http://$(compose port api 3000)/health" | grep -q '"status":"ok"'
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

echo "Combined stack integration checks passed"
