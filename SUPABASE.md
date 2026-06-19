# Deploy do Spack no Supabase

Passo a passo para colocar o bolão num banco real.

## 1. Criar o projeto

1. Acesse https://supabase.com e crie um projeto novo (free tier serve).
2. Defina e **guarde a senha do banco** (database password).
3. Espere o provisionamento terminar (~2 min).

## 2. Pegar a connection string

Em **Project Settings → Database → Connection string → URI**, copie algo como:

```
postgres://postgres:[SUA-SENHA]@db.xxxxxxxx.supabase.co:5432/postgres
```

Troque `[SUA-SENHA]` pela senha definida no passo 1.

> Para apps em produção, o Supabase recomenda a porta **6543** (pooler/PgBouncer).
> Para rodar o `schema.sql` e o seed, use a conexão direta na **5432**.

## 3. Aplicar schema + seed

Na **sua máquina** (com `psql` e `node` instalados), dentro da pasta do projeto:

```bash
export DATABASE_URL="postgres://postgres:SENHA@db.xxxx.supabase.co:5432/postgres"
export JWT_SECRET="uma-chave-bem-longa-e-secreta"
bash deploy-supabase.sh
```

O script aplica `db/schema.sql` (original — `pgcrypto`/`citext` existem no Supabase),
grava o `backend/.env` e roda o seed da Copa 2026.

### Alternativa sem psql

Se não tiver `psql`: abra o **SQL Editor** do Supabase, cole todo o conteúdo de
`db/schema.sql` e execute. Depois, na sua máquina:

```bash
cd backend
cp .env.example .env     # preencha DATABASE_URL, JWT_SECRET e PGSSL=true
npm install
node seed/seed.mjs
```

## 4. Subir o servidor

```bash
cd backend && npm start
```

O front-end (`backend/public/index.html`) é servido automaticamente em `/`.

## Próximos endurecimentos (opcional, sugeridos no README)

- **Row Level Security (RLS)** nas tabelas, isolando dados por usuário.
- **Envio real de e-mail** no fluxo de recuperação de senha (hoje o token é
  devolvido na resposta só em modo dev).
- **Validação de schema** nas rotas (ex.: `zod`).

---

> Observação: o sandbox do Cowork tem rede restrita e provavelmente **não alcança
> o Supabase**, por isso o deploy roda na sua máquina. Para testar a lógica
> dentro do Cowork (sem Supabase), use `bash cowork-local-test.sh`.
