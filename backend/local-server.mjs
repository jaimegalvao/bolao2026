// =====================================================================
// Spack — modo LOCAL "tudo ja pronto" (sem Supabase, sem instalar nada).
// Sobe PostgreSQL EMBUTIDO em UTF8, aplica schema, popula a Copa 2026,
// cria usuario de teste e ADMIN, e sobe o site em :3000.
//   Jogador:  teste@spack.com  /  teste123
//   Admin:    admin@spack.com  /  admin123
// Re-semeia automaticamente quando SEED_VERSION muda (dados atualizados).
// Dados ficam em backend/.localdb e persistem.
// =====================================================================
import EmbeddedPostgres from 'embedded-postgres';
import pkg from 'pg';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const { Client } = pkg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DBDIR = process.env.SPACK_DBDIR || path.join(__dirname, '.localdb');
const PGPORT = 5454;
const URLAPP = 'http://localhost:3000';
const DBURL = 'postgres://spack:spack@localhost:' + PGPORT + '/spack';
const childEnv = { ...process.env, DATABASE_URL: DBURL, PGSSL: 'false', PGCLIENTENCODING: 'UTF8' };
const SEED_VERSION = 6; // bump quando os dados da Copa mudarem -> re-semeia 1x

const log = (m) => console.log('\n>>> ' + m);
const primeiraVez = !fs.existsSync(DBDIR);

const pg = new EmbeddedPostgres({
  databaseDir: DBDIR, user: 'spack', password: 'spack', port: PGPORT, persistent: true,
});

log('Subindo PostgreSQL embutido...');
if (primeiraVez) await pg.initialise();
await pg.start();

// --- garante banco 'spack' em UTF8 ---
const admin = new Client({ host: 'localhost', port: PGPORT, user: 'spack', password: 'spack', database: 'postgres', client_encoding: 'UTF8' });
await admin.connect();
const enc = await admin.query("SELECT pg_encoding_to_char(encoding) AS e FROM pg_database WHERE datname = 'spack'");
const ehUtf8 = enc.rows[0] && enc.rows[0].e === 'UTF8';
if (!ehUtf8) {
  if (enc.rows[0]) log('Banco existente nao esta em UTF8 — recriando em UTF8...');
  await admin.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='spack' AND pid <> pg_backend_pid()").catch(() => {});
  await admin.query('DROP DATABASE IF EXISTS spack');
  await admin.query("CREATE DATABASE spack ENCODING 'UTF8' TEMPLATE template0 LC_COLLATE 'C' LC_CTYPE 'C'");
}
await admin.end();

const c = new Client({ connectionString: DBURL, client_encoding: 'UTF8' });
await c.connect();

// schema (so se nao existe)
const r1 = await c.query("SELECT to_regclass('public.usuario') AS t");
if (!r1.rows[0].t) {
  log('Aplicando schema...');
  await c.query(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
}
// migracoes idempotentes
await c.query('ALTER TABLE usuario ADD COLUMN IF NOT EXISTS admin BOOLEAN NOT NULL DEFAULT false');
await c.query('ALTER TABLE campeonato ADD COLUMN IF NOT EXISTS logo_url TEXT');
await c.query('CREATE TABLE IF NOT EXISTS spack_meta (id INT PRIMARY KEY DEFAULT 1, seed_version INT NOT NULL DEFAULT 0)');
await c.query('INSERT INTO spack_meta (id, seed_version) VALUES (1,0) ON CONFLICT (id) DO NOTHING');
// migracao: palpite permitido ate 1h antes do jogo
await c.query(`CREATE OR REPLACE FUNCTION fn_palpite_antes_do_jogo() RETURNS TRIGGER AS $fn$
DECLARE inicio TIMESTAMPTZ;
BEGIN
    SELECT data_hora INTO inicio FROM jogo WHERE id = NEW.jogo_id;
    IF now() >= inicio - interval '1 hour' THEN
        RAISE EXCEPTION 'Palpites encerrados: faltam menos de 1 hora para o jogo (%).', inicio;
    END IF;
    RETURN NEW;
END;
$fn$ LANGUAGE plpgsql`);

// usuarios padrao
const hashTeste = bcrypt.hashSync('teste123', 10);
await c.query("INSERT INTO usuario (nome,email,telefone,senha_hash,admin) VALUES ($1,$2,$3,$4,false) ON CONFLICT (email) DO NOTHING",
  ['Jogador Teste', 'teste@spack.com', '+5581999999999', hashTeste]);
const hashAdmin = bcrypt.hashSync('admin123', 10);
await c.query("INSERT INTO usuario (nome,email,telefone,senha_hash,admin) VALUES ($1,$2,$3,$4,true) ON CONFLICT (email) DO UPDATE SET admin=true",
  ['Administrador', 'admin@spack.com', '+5581999999900', hashAdmin]);

// decide re-seed: banco vazio OU versao de seed defasada
const nCamp = (await c.query('SELECT count(*)::int AS n FROM campeonato')).rows[0].n;
const verAtual = (await c.query('SELECT seed_version FROM spack_meta WHERE id=1')).rows[0].seed_version;
const precisaSeed = (primeiraVez && nCamp === 0) || verAtual < SEED_VERSION;

if (precisaSeed) {
  log(verAtual < SEED_VERSION && nCamp > 0
    ? 'Atualizando a tabela da Copa para a versao mais recente...'
    : 'Populando Copa do Mundo 2026 (so na primeira vez)...');
  await runNode(['seed/seed.mjs']);
  await c.query('UPDATE spack_meta SET seed_version=$1 WHERE id=1', [SEED_VERSION]);
}
await c.end();

// --- servidor web ---
log('Iniciando o Spack em ' + URLAPP);
console.log('    Jogador:  teste@spack.com  /  teste123');
console.log('    Admin:    admin@spack.com  /  admin123\n');
const serverEnv = { ...childEnv, NODE_ENV: 'production', PORT: '3000',
  JWT_SECRET: process.env.JWT_SECRET || 'chave-local-do-spack-troque-se-for-publicar' };
const srv = spawn('node', ['src/server.js'], { cwd: __dirname, stdio: 'inherit', env: serverEnv });

setTimeout(() => abrirNavegador(URLAPP), 2000);
function abrirNavegador(url) {
  const cmd = process.platform === 'win32' ? 'start' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  try { spawn(cmd, [url], { shell: true, stdio: 'ignore', detached: true }).unref(); } catch (e) {}
}
function encerrar() { try { srv.kill(); } catch (e) {} pg.stop().finally(() => process.exit(0)); }
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
srv.on('exit', () => pg.stop().finally(() => process.exit(0)));

function runNode(args) {
  return new Promise((resolve, reject) => {
    const p = spawn('node', args, { cwd: __dirname, stdio: 'inherit', env: childEnv });
    p.on('exit', function (code) {
      if (code === 0) resolve();
      else reject(new Error('processo encerrou com codigo ' + code));
    });
  });
}
