import assert from "node:assert/strict";
import { test } from "node:test";
import { postgresConfig } from "./postgres-config";

test("Aiven requires its CA and keeps certificate verification enabled", () => {
  const saved = process.env.AIVEN_CA_BASE64;
  try {
    delete process.env.AIVEN_CA_BASE64;
    const uri = "postgresql://user:p%40ss@db.aivencloud.com:24567/defaultdb?sslmode=require";
    assert.throws(() => postgresConfig(uri), /AIVEN_CA_BASE64/);
    process.env.AIVEN_CA_BASE64 = Buffer.from("example CA").toString("base64");
    const config = postgresConfig(uri);
    assert.deepEqual(config.ssl, { ca: "example CA", rejectUnauthorized: true });
    assert.equal(config.connectionString, undefined);
    assert.equal(config.port, 24567);
    assert.equal(config.password, "p@ss");
    assert.equal(config.database, "defaultdb");
  } finally {
    if (saved === undefined) delete process.env.AIVEN_CA_BASE64;
    else process.env.AIVEN_CA_BASE64 = saved;
  }
});

test("other Postgres providers retain their original TLS settings", () => {
  const connectionString = "postgresql://user@db.neon.tech/app?sslmode=verify-full";
  assert.deepEqual(postgresConfig(connectionString), { connectionString });
});
