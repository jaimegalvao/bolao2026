# Spack — Bolão Esportivo

Plataforma de palpites em campeonatos: usuários entram em ligas, palpitam placares,
melhor jogador e artilheiros, e disputam rankings. Apuração de pontos **síncrona**.

## Stack
PostgreSQL (Supabase) · Node.js + Express · JWT + bcrypt

## Arquitetura de 7 agentes/skills

| Agente | Domínio | Requisitos |
|---|---|---|
| AuthAgent | Identidade | login, cadastro de usuário, esqueci a senha |
| TournamentAgent | Estrutura esportiva | campeonato, times, jogos, jogadores |
| RulesAgent | Regras | regras de pontos |
| LeagueAgent | Comunidade | ligas com usuários |
| PredictionAgent | Palpites | palpites |
| ResultAgent | Apuração | resultados, melhor jogador, gols |
| ScoringAgent | Pontos | extrato, ranking (liga/rodada/fase/campeonato) |

### Fluxo de apuração (síncrono)
```
ResultAgent grava resultado ──┐
                              │ (mesma transação)
                              ▼
ScoringAgent.apurarJogo() lê regra + palpites → grava ponto_palpite
                              ▼
        extrato de pontos  +  rankings (views)
```

## Setup do banco
```bash
psql "$DATABASE_URL" -f db/schema.sql
```

## Setup do backend
```bash
cd backend
npm install
cp .env.example .env   # preencha DATABASE_URL e JWT_SECRET
npm run dev
```

`.env`:
```
DATABASE_URL=postgres://usuario:senha@host:5432/spack
JWT_SECRET=uma-chave-longa-e-secreta
PGSSL=true        # true em Supabase/Railway
NODE_ENV=development
PORT=3000
```

## Testes
```bash
cd backend
NODE_ENV=test node test_e2e.mjs   # 30 verificações de ponta a ponta
node test_scoring.mjs             # 9 cenários de pontuação isolados
```

## Rodar localmente no Cowork (sem Supabase)
Para testar tudo dentro do próprio ambiente, sem banco externo:

```bash
# 1. Sobe um Postgres local (uma vez por sessão)
PGBIN=$(ls -d /usr/lib/postgresql/*/bin)
chown -R postgres /home/claude/pgdata 2>/dev/null
su postgres -s /bin/bash -c "$PGBIN/initdb -D /home/claude/pgdata -U spack --auth=trust"
su postgres -s /bin/bash -c "$PGBIN/pg_ctl -D /home/claude/pgdata -l /tmp/pg.log -o '-p 5433 -k /tmp' start"
su postgres -s /bin/bash -c "$PGBIN/psql -h /tmp -p 5433 -U spack -d postgres -c 'CREATE DATABASE spack;'"
su postgres -s /bin/bash -c "$PGBIN/psql -h /tmp -p 5433 -U spack -d spack -f db/schema.sql"

# 2. Configura o .env apontando para o socket local
cd backend
echo 'DATABASE_URL=postgres://spack@/spack?host=/tmp&port=5433' > .env
echo 'JWT_SECRET=chave-de-teste' >> .env
echo 'PGSSL=false' >> .env
echo 'NODE_ENV=development' >> .env

# 3. Instala e roda
npm install
node src/server.js
```

> Nota: o ambiente Cowork usa `bcryptjs` (puro JS) em vez de `bcrypt`,
> porque a rede restrita bloqueia o download do binário nativo do bcrypt.


## Skills (Cowork)
Em `skills/` — uma pasta por agente, cada uma com `SKILL.md`. Copie para a pasta
de skills do seu ambiente Cowork. Cada skill documenta entidades, endpoints,
regras invioláveis e dependências entre agentes.

## Carga de dados — Copa do Mundo 2026
Um seed pronto popula o banco com a Copa real: 48 seleções nos 12 grupos
(A–L), 144 jogadores (craques reais), 72 jogos da fase de grupos com datas
oficiais. Os jogos cujas datas já passaram entram como `encerrado` com placar
e gols; os futuros ficam abertos a palpite.

```bash
cd backend && node seed/seed.mjs
```

É idempotente: reexecutar apaga e recria o campeonato "Copa do Mundo 2026".

## Próximos passos sugeridos
- Front-end (HTML/JS + Tailwind) consumindo a API
- Row Level Security no Supabase para isolar dados por usuário
- Envio real de e-mail no fluxo de recuperação de senha
- Validação de schema nas rotas (ex.: zod)
