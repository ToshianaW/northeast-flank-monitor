import type { ClientConfig } from "pg";

/** Aiven uses a project CA. Parse the URI separately so sslmode cannot override it. */
export function postgresConfig(connectionString: string | undefined): ClientConfig {
  if (!connectionString) throw new Error("Missing PostgreSQL connection string");
  const uri = new URL(connectionString);
  if (!uri.hostname.endsWith(".aivencloud.com")) return { connectionString };
  const ca = process.env.AIVEN_CA_BASE64;
  if (!ca) throw new Error("AIVEN_CA_BASE64 is required for Aiven");
  return {
    host: uri.hostname,
    port: Number(uri.port || 5432),
    user: decodeURIComponent(uri.username),
    password: decodeURIComponent(uri.password),
    database: decodeURIComponent(uri.pathname.slice(1)),
    ssl: { ca: Buffer.from(ca, "base64").toString("utf8"), rejectUnauthorized: true },
    connectionTimeoutMillis: 10000,
  };
}
