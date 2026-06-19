import { Router } from 'express';
import { query } from '../db.js';
import { autenticar } from '../auth.js';

const r = Router();
r.use(autenticar);

// Campeonato em andamento (o seed cria "Copa do Mundo 2026")
r.get('/feed/campeonato', async (_req, res) => {
  const { rows: [c] } = await query(
    `SELECT * FROM campeonato WHERE status='em_andamento' ORDER BY criado_em DESC LIMIT 1`);
  if (!c) return res.status(404).json({ erro: 'Nenhum campeonato ativo' });
  res.json(c);
});

// Jogos do campeonato com nomes dos times, resultado e o palpite do usuário (se houver) numa liga
r.get('/feed/jogos', async (req, res) => {
  const { campeonato_id, liga_id } = req.query;
  const usuario_id = req.usuario.sub;
  const { rows } = await query(`
    SELECT j.id, j.rodada, j.fase, j.data_hora, j.status,
           tc.id AS casa_id, tc.nome AS casa_nome,
           tf.id AS fora_id, tf.nome AS fora_nome,
           res.placar_casa AS res_casa, res.placar_fora AS res_fora,
           res.melhor_jogador_id AS res_melhor,
           mj.nome AS res_melhor_nome, mj.time_id AS res_melhor_time,
           p.id AS palpite_id, p.placar_casa AS pal_casa, p.placar_fora AS pal_fora,
           p.melhor_jogador_id AS pal_melhor, pmj.nome AS pal_melhor_nome,
           pp.pontos,
           (SELECT count(*)::int FROM palpite WHERE jogo_id = j.id) AS n_palpites
    FROM jogo j
    JOIN time tc ON tc.id = j.time_casa_id
    JOIN time tf ON tf.id = j.time_fora_id
    LEFT JOIN resultado res ON res.jogo_id = j.id
    LEFT JOIN jogador mj ON mj.id = res.melhor_jogador_id
    LEFT JOIN palpite p ON p.jogo_id = j.id AND p.usuario_id = $1 AND p.liga_id = $2
    LEFT JOIN jogador pmj ON pmj.id = p.melhor_jogador_id
    LEFT JOIN ponto_palpite pp ON pp.palpite_id = p.id
    WHERE j.campeonato_id = $3
    ORDER BY j.data_hora, j.rodada`,
    [usuario_id, liga_id || null, campeonato_id]);
  res.json(rows);
});

// Jogadores de um time (para o seletor de melhor jogador / artilheiros)
r.get('/feed/times/:id/jogadores', async (req, res) => {
  const { rows } = await query(
    'SELECT id, nome, posicao, numero FROM jogador WHERE time_id = $1 ORDER BY numero',
    [req.params.id]);
  res.json(rows);
});


// Classificacao por grupo (calculada a partir dos resultados reais)
r.get('/campeonatos/:id/classificacao', async (req, res) => {
  const { rows } = await query(`
    WITH g AS (
      SELECT j.time_casa_id ca, j.time_fora_id fo, r.placar_casa pc, r.placar_fora pf
      FROM jogo j JOIN resultado r ON r.jogo_id = j.id
      WHERE j.campeonato_id = $1
    ),
    linhas AS (
      SELECT ca AS time_id, pc AS gp, pf AS gc FROM g
      UNION ALL
      SELECT fo AS time_id, pf AS gp, pc AS gc FROM g
    )
    SELECT t.id, t.nome,
      substring(t.nome from 'Grupo ([A-Za-z])') AS grupo,
      count(l.time_id)::int AS j,
      count(*) FILTER (WHERE l.gp > l.gc)::int AS v,
      count(*) FILTER (WHERE l.gp = l.gc)::int AS e,
      count(*) FILTER (WHERE l.gp < l.gc)::int AS d,
      COALESCE(sum(l.gp),0)::int AS gp,
      COALESCE(sum(l.gc),0)::int AS gc,
      COALESCE(sum(l.gp - l.gc),0)::int AS sg,
      COALESCE(sum(CASE WHEN l.gp>l.gc THEN 3 WHEN l.gp=l.gc THEN 1 ELSE 0 END),0)::int AS pts
    FROM time t LEFT JOIN linhas l ON l.time_id = t.id
    WHERE t.campeonato_id = $1
    GROUP BY t.id, t.nome
    ORDER BY grupo NULLS LAST, pts DESC, sg DESC, gp DESC, t.nome`,
    [req.params.id]);
  res.json(rows);
});


// Palpites de uma partida (visiveis apenas APOS o inicio do jogo)
r.get('/jogos/:id/palpites', async (req, res) => {
  const { rows: [jg] } = await query('SELECT data_hora FROM jogo WHERE id = $1', [req.params.id]);
  if (!jg) return res.status(404).json({ erro: 'Jogo nao encontrado' });
  if (new Date(jg.data_hora) > new Date())
    return res.status(403).json({ erro: 'Os palpites ficam visiveis apos o inicio do jogo' });
  const { rows } = await query(`
    SELECT u.nome AS usuario, l.nome AS liga,
           p.placar_casa, p.placar_fora,
           mj.nome AS craque,
           COALESCE((SELECT json_agg(json_build_object('nome', jg.nome, 'qtd', pgo.qtd_gols) ORDER BY jg.nome)
                     FROM palpite_gol pgo JOIN jogador jg ON jg.id = pgo.jogador_id
                     WHERE pgo.palpite_id = p.id), '[]') AS gols,
           pp.pontos
    FROM palpite p
    JOIN usuario u ON u.id = p.usuario_id
    JOIN liga l    ON l.id = p.liga_id
    LEFT JOIN jogador mj ON mj.id = p.melhor_jogador_id
    LEFT JOIN ponto_palpite pp ON pp.palpite_id = p.id
    WHERE p.jogo_id = $1
    ORDER BY l.nome, COALESCE(pp.pontos,0) DESC, u.nome`,
    [req.params.id]);
  res.json(rows);
});

export default r;
