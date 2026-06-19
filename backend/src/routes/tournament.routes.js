import { Router } from 'express';
import { query } from '../db.js';
import { autenticar, exigirAdmin } from '../auth.js';

const r = Router();
r.use(autenticar);

// --- Campeonato ---
r.post('/campeonatos', exigirAdmin, async (req, res) => {
  const { nome, temporada, logo_url } = req.body;
  try {
    const { rows: [c] } = await query(
      `INSERT INTO campeonato (nome, temporada, logo_url, criado_por)
       VALUES ($1,$2,$3,$4) RETURNING *`, [nome, temporada, logo_url ?? null, req.usuario.sub]);
    res.status(201).json(c);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'Campeonato/temporada já existe' });
    res.status(500).json({ erro: 'Falha ao criar campeonato' });
  }
});

r.get('/campeonatos', async (_req, res) => {
  const { rows } = await query('SELECT * FROM campeonato ORDER BY criado_em DESC');
  res.json(rows);
});

// --- Times ---
r.post('/times', exigirAdmin, async (req, res) => {
  const { campeonato_id, nome, escudo_url } = req.body;
  const { rows: [t] } = await query(
    `INSERT INTO time (campeonato_id, nome, escudo_url)
     VALUES ($1,$2,$3) RETURNING *`, [campeonato_id, nome, escudo_url]);
  res.status(201).json(t);
});

r.get('/campeonatos/:id/times', async (req, res) => {
  const { rows } = await query('SELECT * FROM time WHERE campeonato_id = $1 ORDER BY nome',
    [req.params.id]);
  res.json(rows);
});

// --- Jogadores ---
r.post('/jogadores', exigirAdmin, async (req, res) => {
  const { time_id, nome, posicao, numero } = req.body;
  const { rows: [j] } = await query(
    `INSERT INTO jogador (time_id, nome, posicao, numero)
     VALUES ($1,$2,$3,$4) RETURNING *`, [time_id, nome, posicao, numero]);
  res.status(201).json(j);
});

r.get('/times/:id/jogadores', async (req, res) => {
  const { rows } = await query(
    `SELECT j.*, COALESCE((SELECT sum(qtd_gols)::int FROM resultado_gol WHERE jogador_id = j.id),0) AS gols
     FROM jogador j WHERE j.time_id = $1 ORDER BY j.numero`,
    [req.params.id]);
  res.json(rows);
});

// --- Jogos ---
r.post('/jogos', exigirAdmin, async (req, res) => {
  const { campeonato_id, time_casa_id, time_fora_id, data_hora, rodada, fase } = req.body;
  try {
    const { rows: [j] } = await query(
      `INSERT INTO jogo (campeonato_id, time_casa_id, time_fora_id, data_hora, rodada, fase)
       VALUES ($1,$2,$3,$4,$5,COALESCE($6::fase_jogo,'rodada_unica')) RETURNING *`,
      [campeonato_id, time_casa_id, time_fora_id, data_hora, rodada, fase]);
    res.status(201).json(j);
  } catch (e) {
    res.status(400).json({ erro: e.message });
  }
});

r.get('/campeonatos/:id/jogos', async (req, res) => {
  const { rows } = await query(
    `SELECT * FROM jogo WHERE campeonato_id = $1 ORDER BY rodada, data_hora`,
    [req.params.id]);
  res.json(rows);
});


// ===================== EDICAO / EXCLUSAO (admin) =====================
r.put('/campeonatos/:id', exigirAdmin, async (req, res) => {
  const { nome, temporada, status, logo_url } = req.body;
  try {
    const { rows: [c] } = await query(
      `UPDATE campeonato SET nome=COALESCE($2,nome), temporada=COALESCE($3,temporada),
       status=COALESCE($4::status_campeonato,status), logo_url=COALESCE($5,logo_url) WHERE id=$1 RETURNING *`,
      [req.params.id, nome ?? null, temporada ?? null, status ?? null, logo_url ?? null]);
    c ? res.json(c) : res.status(404).json({ erro: 'Campeonato nao encontrado' });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'Campeonato/temporada ja existe' });
    res.status(400).json({ erro: e.message });
  }
});
r.delete('/campeonatos/:id', exigirAdmin, async (req, res) => {
  await query('DELETE FROM campeonato WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
});

r.put('/times/:id', exigirAdmin, async (req, res) => {
  const { nome, escudo_url } = req.body;
  const { rows: [t] } = await query(
    `UPDATE time SET nome=COALESCE($2,nome), escudo_url=COALESCE($3,escudo_url) WHERE id=$1 RETURNING *`,
    [req.params.id, nome ?? null, escudo_url ?? null]);
  t ? res.json(t) : res.status(404).json({ erro: 'Time nao encontrado' });
});
r.delete('/times/:id', exigirAdmin, async (req, res) => {
  try { await query('DELETE FROM time WHERE id=$1', [req.params.id]); res.json({ ok: true }); }
  catch (e) { res.status(400).json({ erro: 'Nao foi possivel excluir (o time pode ter jogos vinculados).' }); }
});

r.put('/jogadores/:id', exigirAdmin, async (req, res) => {
  const { nome, posicao, numero } = req.body;
  const { rows: [j] } = await query(
    `UPDATE jogador SET nome=COALESCE($2,nome), posicao=COALESCE($3,posicao), numero=COALESCE($4,numero) WHERE id=$1 RETURNING *`,
    [req.params.id, nome ?? null, posicao ?? null, numero ?? null]);
  j ? res.json(j) : res.status(404).json({ erro: 'Jogador nao encontrado' });
});
r.delete('/jogadores/:id', exigirAdmin, async (req, res) => {
  try { await query('DELETE FROM jogador WHERE id=$1', [req.params.id]); res.json({ ok: true }); }
  catch (e) { res.status(400).json({ erro: 'Nao foi possivel excluir o jogador.' }); }
});

r.put('/jogos/:id', exigirAdmin, async (req, res) => {
  const { time_casa_id, time_fora_id, data_hora, rodada, fase, status } = req.body;
  try {
    const { rows: [j] } = await query(
      `UPDATE jogo SET time_casa_id=COALESCE($2,time_casa_id), time_fora_id=COALESCE($3,time_fora_id),
         data_hora=COALESCE($4,data_hora), rodada=COALESCE($5,rodada),
         fase=COALESCE($6::fase_jogo,fase), status=COALESCE($7::status_jogo,status)
       WHERE id=$1 RETURNING *`,
      [req.params.id, time_casa_id ?? null, time_fora_id ?? null, data_hora ?? null,
       rodada ?? null, fase ?? null, status ?? null]);
    j ? res.json(j) : res.status(404).json({ erro: 'Jogo nao encontrado' });
  } catch (e) { res.status(400).json({ erro: e.message }); }
});
r.delete('/jogos/:id', exigirAdmin, async (req, res) => {
  await query('DELETE FROM jogo WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
});

export default r;
