// Applies database/schema.sql to the PostgreSQL database in DATABASE_URL.
// Usage:
//   PowerShell:  $env:DATABASE_URL = "postgres://...";  node scripts/apply-schema.mjs
//   bash:        DATABASE_URL="postgres://..." node scripts/apply-schema.mjs
// Optional arg: path to a custom .sql file (defaults to ../../database/schema.sql).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = process.argv[2] ?? path.resolve(__dirname, '../../database/schema.sql');
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('❌ DATABASE_URL is not set.');
  console.error('   PowerShell:  $env:DATABASE_URL = "postgres://..."  then rerun this script.');
  process.exit(1);
}

const sql = readFileSync(schemaPath, 'utf8');
const client = new pg.Client({
  connectionString,
  // Managed providers (Render/Neon/Supabase) require TLS; accept their self-signed certs.
  ssl: /sslmode=disable/.test(connectionString) ? undefined : { rejectUnauthorized: false },
});

try {
  await client.connect();
  console.log(`📄 Applying ${schemaPath} …`);
  await client.query(sql);
  console.log('✅ Schema applied successfully.');
} catch (err) {
  console.error('❌ Schema apply failed:', err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
