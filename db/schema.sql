-- =====================================================================
-- SPACK — Plataforma de Bolão Esportivo
-- Schema PostgreSQL (compatível Supabase)
-- Apuração síncrona | Palpite de gols em modo DETALHADO
-- =====================================================================

-- Extensões
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS citext;     -- email case-insensitive

-- =====================================================================
-- ENUMS
-- =====================================================================
CREATE TYPE status_campeonato AS ENUM ('criado', 'em_andamento', 'encerrado');
CREATE TYPE fase_jogo         AS ENUM ('grupos', 'oitavas', 'quartas', 'semi', 'final', 'rodada_unica');
CREATE TYPE status_jogo       AS ENUM ('agendado', 'em_andamento', 'encerrado', 'cancelado');
CREATE TYPE papel_liga        AS ENUM ('dono', 'membro');

-- =====================================================================
-- AUTH — AuthAgent
-- =====================================================================
CREATE TABLE usuario (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome         TEXT        NOT NULL CHECK (length(trim(nome)) >= 2),
    email        CITEXT      NOT NULL UNIQUE,
    telefone     TEXT        NOT NULL CHECK (telefone ~ '^\+?[1-9]\d{7,14}$'), -- E.164
    senha_hash   TEXT        NOT NULL,
    admin        BOOLEAN     NOT NULL DEFAULT false,
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tokens de redefinição de senha (esqueci a senha) — uso único, TTL
CREATE TABLE token_reset_senha (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id  UUID NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    token_hash  TEXT NOT NULL,                         -- guarda o HASH do token, nunca o token cru
    expira_em   TIMESTAMPTZ NOT NULL,
    usado_em    TIMESTAMPTZ,
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_token_reset_usuario ON token_reset_senha(usuario_id);
CREATE INDEX idx_token_reset_expira  ON token_reset_senha(expira_em) WHERE usado_em IS NULL;

-- =====================================================================
-- ESTRUTURA ESPORTIVA — TournamentAgent
-- =====================================================================
CREATE TABLE campeonato (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome       TEXT NOT NULL,
    temporada  TEXT NOT NULL,                          -- ex: "2026"
    status     status_campeonato NOT NULL DEFAULT 'criado',
    logo_url   TEXT,
    criado_por UUID REFERENCES usuario(id) ON DELETE SET NULL,
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (nome, temporada)
);

CREATE TABLE time (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campeonato_id UUID NOT NULL REFERENCES campeonato(id) ON DELETE CASCADE,
    nome          TEXT NOT NULL,
    escudo_url    TEXT,
    UNIQUE (campeonato_id, nome)
);
CREATE INDEX idx_time_campeonato ON time(campeonato_id);

CREATE TABLE jogador (
    id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    time_id  UUID NOT NULL REFERENCES time(id) ON DELETE CASCADE,
    nome     TEXT NOT NULL,
    posicao  TEXT,                                     -- goleiro, zagueiro, etc.
    numero   INT CHECK (numero BETWEEN 1 AND 99),
    UNIQUE (time_id, numero)
);
CREATE INDEX idx_jogador_time ON jogador(time_id);

CREATE TABLE jogo (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campeonato_id UUID NOT NULL REFERENCES campeonato(id) ON DELETE CASCADE,
    time_casa_id  UUID NOT NULL REFERENCES time(id),
    time_fora_id  UUID NOT NULL REFERENCES time(id),
    data_hora     TIMESTAMPTZ NOT NULL,
    rodada        INT NOT NULL CHECK (rodada > 0),
    fase          fase_jogo NOT NULL DEFAULT 'rodada_unica',
    status        status_jogo NOT NULL DEFAULT 'agendado',
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (time_casa_id <> time_fora_id)
);
CREATE INDEX idx_jogo_campeonato ON jogo(campeonato_id);
CREATE INDEX idx_jogo_rodada      ON jogo(campeonato_id, rodada);
CREATE INDEX idx_jogo_fase        ON jogo(campeonato_id, fase);

-- Garante via trigger que os dois times pertencem ao mesmo campeonato do jogo
CREATE OR REPLACE FUNCTION fn_valida_times_do_jogo() RETURNS TRIGGER AS $$
BEGIN
    IF (SELECT campeonato_id FROM time WHERE id = NEW.time_casa_id) <> NEW.campeonato_id
       OR (SELECT campeonato_id FROM time WHERE id = NEW.time_fora_id) <> NEW.campeonato_id THEN
        RAISE EXCEPTION 'Os times do jogo devem pertencer ao mesmo campeonato (%).', NEW.campeonato_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_valida_times_do_jogo
    BEFORE INSERT OR UPDATE ON jogo
    FOR EACH ROW EXECUTE FUNCTION fn_valida_times_do_jogo();

-- =====================================================================
-- REGRAS DE PONTOS — RulesAgent
-- Uma regra ATIVA por campeonato.
-- =====================================================================
CREATE TABLE regra_pontos (
    id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campeonato_id            UUID NOT NULL REFERENCES campeonato(id) ON DELETE CASCADE,
    ativa                    BOOLEAN NOT NULL DEFAULT true,
    -- Pontuação por critério:
    pts_placar_exato         INT NOT NULL DEFAULT 10,  -- acertou placar cheio
    pts_acerto_vencedor      INT NOT NULL DEFAULT 5,   -- acertou quem ganhou
    pts_acerto_empate        INT NOT NULL DEFAULT 5,   -- previu empate e empatou
    pts_acerto_saldo_gols    INT NOT NULL DEFAULT 3,   -- acertou diferença de gols
    pts_melhor_jogador       INT NOT NULL DEFAULT 4,   -- acertou o melhor jogador
    pts_jogador_marcou       INT NOT NULL DEFAULT 2,   -- acertou QUE o jogador marcou
    pts_jogador_qtd_gols     INT NOT NULL DEFAULT 3,   -- acertou QUANTOS gols (modo detalhado)
    criado_em                TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- No máximo uma regra ativa por campeonato
CREATE UNIQUE INDEX idx_regra_ativa_unica
    ON regra_pontos(campeonato_id) WHERE ativa = true;

-- =====================================================================
-- LIGAS — LeagueAgent
-- =====================================================================
CREATE TABLE liga (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campeonato_id  UUID NOT NULL REFERENCES campeonato(id) ON DELETE CASCADE,
    nome           TEXT NOT NULL,
    dono_id        UUID NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    codigo_convite TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(6), 'hex'),
    criado_em      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_liga_campeonato ON liga(campeonato_id);

CREATE TABLE liga_usuario (
    liga_id    UUID NOT NULL REFERENCES liga(id) ON DELETE CASCADE,
    usuario_id UUID NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    papel      papel_liga NOT NULL DEFAULT 'membro',
    entrou_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (liga_id, usuario_id)
);
CREATE INDEX idx_liga_usuario_usuario ON liga_usuario(usuario_id);

-- O dono entra automaticamente como membro 'dono'
CREATE OR REPLACE FUNCTION fn_dono_entra_na_liga() RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO liga_usuario (liga_id, usuario_id, papel)
    VALUES (NEW.id, NEW.dono_id, 'dono')
    ON CONFLICT DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_dono_entra_na_liga
    AFTER INSERT ON liga
    FOR EACH ROW EXECUTE FUNCTION fn_dono_entra_na_liga();

-- =====================================================================
-- PALPITES — PredictionAgent
-- =====================================================================
CREATE TABLE palpite (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id       UUID NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    liga_id          UUID NOT NULL REFERENCES liga(id) ON DELETE CASCADE,
    jogo_id          UUID NOT NULL REFERENCES jogo(id) ON DELETE CASCADE,
    placar_casa      INT NOT NULL CHECK (placar_casa >= 0),
    placar_fora      INT NOT NULL CHECK (placar_fora >= 0),
    melhor_jogador_id UUID REFERENCES jogador(id) ON DELETE SET NULL,
    criado_em        TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (usuario_id, liga_id, jogo_id)             -- 1 palpite por usuário/jogo/liga
);
CREATE INDEX idx_palpite_jogo ON palpite(jogo_id);
CREATE INDEX idx_palpite_liga ON palpite(liga_id);

-- Palpite de gols por jogador (modo DETALHADO: jogador + quantidade)
CREATE TABLE palpite_gol (
    palpite_id UUID NOT NULL REFERENCES palpite(id) ON DELETE CASCADE,
    jogador_id UUID NOT NULL REFERENCES jogador(id) ON DELETE CASCADE,
    qtd_gols   INT NOT NULL CHECK (qtd_gols > 0),
    PRIMARY KEY (palpite_id, jogador_id)
);

-- Bloqueia criação/edição de palpite após o início do jogo
CREATE OR REPLACE FUNCTION fn_palpite_antes_do_jogo() RETURNS TRIGGER AS $$
DECLARE inicio TIMESTAMPTZ;
BEGIN
    SELECT data_hora INTO inicio FROM jogo WHERE id = NEW.jogo_id;
    IF now() >= inicio - interval '1 hour' THEN
        RAISE EXCEPTION 'Palpites encerrados: faltam menos de 1 hora para o jogo (%).', inicio;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_palpite_antes_do_jogo
    BEFORE INSERT OR UPDATE ON palpite
    FOR EACH ROW EXECUTE FUNCTION fn_palpite_antes_do_jogo();

-- =====================================================================
-- RESULTADOS — ResultAgent
-- =====================================================================
CREATE TABLE resultado (
    jogo_id          UUID PRIMARY KEY REFERENCES jogo(id) ON DELETE CASCADE,
    placar_casa      INT NOT NULL CHECK (placar_casa >= 0),
    placar_fora      INT NOT NULL CHECK (placar_fora >= 0),
    melhor_jogador_id UUID REFERENCES jogador(id) ON DELETE SET NULL,
    registrado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE resultado_gol (
    jogo_id    UUID NOT NULL REFERENCES resultado(jogo_id) ON DELETE CASCADE,
    jogador_id UUID NOT NULL REFERENCES jogador(id) ON DELETE CASCADE,
    qtd_gols   INT NOT NULL CHECK (qtd_gols > 0),
    PRIMARY KEY (jogo_id, jogador_id)
);

-- =====================================================================
-- PONTUAÇÃO / EXTRATO — ScoringAgent
-- =====================================================================
CREATE TABLE ponto_palpite (
    palpite_id       UUID PRIMARY KEY REFERENCES palpite(id) ON DELETE CASCADE,
    pontos           INT NOT NULL DEFAULT 0,
    -- Detalhamento por critério (alimenta o extrato):
    det_placar_exato     INT NOT NULL DEFAULT 0,
    det_vencedor         INT NOT NULL DEFAULT 0,
    det_empate           INT NOT NULL DEFAULT 0,
    det_saldo_gols       INT NOT NULL DEFAULT 0,
    det_melhor_jogador   INT NOT NULL DEFAULT 0,
    det_jogador_marcou   INT NOT NULL DEFAULT 0,
    det_jogador_qtd_gols INT NOT NULL DEFAULT 0,
    apurado_em       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================================================================
-- VIEWS DE RANKING (por liga, rodada, fase, campeonato)
-- =====================================================================

-- Pontos consolidados por palpite com dimensões de jogo
CREATE VIEW vw_pontos AS
SELECT p.usuario_id,
       p.liga_id,
       l.campeonato_id,
       j.rodada,
       j.fase,
       pp.pontos
FROM ponto_palpite pp
JOIN palpite p ON p.id = pp.palpite_id
JOIN jogo j    ON j.id = p.jogo_id
JOIN liga l    ON l.id = p.liga_id;

-- Ranking por LIGA (campeonato inteiro dentro da liga)
CREATE VIEW vw_ranking_liga AS
SELECT liga_id, usuario_id, SUM(pontos) AS total,
       RANK() OVER (PARTITION BY liga_id ORDER BY SUM(pontos) DESC) AS posicao
FROM vw_pontos GROUP BY liga_id, usuario_id;

-- Ranking por RODADA
CREATE VIEW vw_ranking_rodada AS
SELECT liga_id, rodada, usuario_id, SUM(pontos) AS total,
       RANK() OVER (PARTITION BY liga_id, rodada ORDER BY SUM(pontos) DESC) AS posicao
FROM vw_pontos GROUP BY liga_id, rodada, usuario_id;

-- Ranking por FASE
CREATE VIEW vw_ranking_fase AS
SELECT liga_id, fase, usuario_id, SUM(pontos) AS total,
       RANK() OVER (PARTITION BY liga_id, fase ORDER BY SUM(pontos) DESC) AS posicao
FROM vw_pontos GROUP BY liga_id, fase, usuario_id;

-- Ranking por CAMPEONATO (todas as ligas do campeonato)
CREATE VIEW vw_ranking_campeonato AS
SELECT campeonato_id, usuario_id, SUM(pontos) AS total,
       RANK() OVER (PARTITION BY campeonato_id ORDER BY SUM(pontos) DESC) AS posicao
FROM vw_pontos GROUP BY campeonato_id, usuario_id;
