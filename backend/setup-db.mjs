// Aplica db/schema.sql no banco apontado por DATABASE_URL (.env).
// Rode UMA vez por banco novo. Em produção use Supabase (PGSSL=true).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';
import pkg from 'pg';

const { Client } = pkg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');

const c = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false,
});

try {
  await c.connect();
  await c.query(sql);
  console.log('Schema aplicado com sucesso.');
} catch (e) {
  if (/already exists|já existe/i.test(e.message)) {
    console.log('Schema já existia — seguindo em frente.');
  } else {
    console.error('Falha ao aplicar schema:', e.message);
    process.exit(1);
  }
} finally {
  await c.end();
}
