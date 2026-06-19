import { Router } from 'express';
import { query, withTransaction } from '../db.js';
import { autenticar, exigirAdmin } from '../auth.js';

const r = Router();
r.use(autenticar);

// =================== RulesAgent ===================
// Cadastro de regras de pontos. Desativa a anterior ao criar nova.
r.post('/regras', exigirAdmin, async (req, res) => {
  const { campeonato_id, ...pts } = req.body;
  try {
    const novo = await withTransaction(async (c) => {
      await c.query('UPDATE regra_pontos SET ativa = false WHERE campeonato_id = $1', [campeonato_id]);
      const cols = ['pts_placar_exato','pts_acerto_vencedor','pts_acerto_empate',
        'pts_acerto_saldo_gols','pts_melhor_jogador','pts_jogador_marcou','pts_jogador_qtd_gols'];
      const vals = cols.map(k => pts[k]);
      const { rows: [reg] } = await c.query(
        `INSERT INTO regra_pontos (campeonato_id, ${cols.join(',')})
         VALUES ($1,${cols.map((_, i) => '$' + (i + 2)).join(',')}) RETURNING *`,
        [campeonato_id, ...vals]);
      return reg;
    });
    res.status(201).json(novo);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

r.get('/campeonatos/:id/regra', async (req, res) => {
  const { rows: [reg] } = await query(
    'SELECT * FROM regra_pontos WHERE campeonato_id = $1 AND ativa = true', [req.params.id]);
  reg ? res.json(reg) : res.status(404).json({ erro: 'Sem regra ativa' });
});

// =================== LeagueAgent ===================
// Cadastro de liga (o dono entra automaticamente via trigger)
r.post('/ligas', async (req, res) => {
  const { campeonato_id, nome } = req.body;
  const { rows: [l] } = await query(
    `INSERT INTO liga (campeonato_id, nome, dono_id)
     VALUES ($1,$2,$3) RETURNING *`, [campeonato_id, nome, req.usuario.sub]);
  res.status(201).json(l);
});

// Entrar em liga por código de convite (cadastro de usuários na liga)
r.post('/ligas/entrar', async (req, res) => {
  const { codigo_convite } = req.body;
  const { rows: [l] } = await query('SELECT id FROM liga WHERE codigo_convite = $1', [codigo_convite]);
  if (!l) return res.status(404).json({ erro: 'Código inválido' });
  await query(
    `INSERT INTO liga_usuario (liga_id, usuario_id) VALUES ($1,$2)
     ON CONFLICT DO NOTHING`, [l.id, req.usuario.sub]);
  res.json({ ok: true, liga_id: l.id });
});

r.get('/minhas-ligas', async (req, res) => {
  const { rows } = await query(
    `SELECT l.*, lu.papel FROM liga l
     JOIN liga_usuario lu ON lu.liga_id = l.id
     WHERE lu.usuario_id = $1`, [req.usuario.sub]);
  res.json(rows);
});

// =================== PredictionAgent ===================
// Cadastro de palpite (placar + melhor jogador + gols detalhados)
r.post('/palpites', async (req, res) => {
  const { liga_id, jogo_id, placar_casa, placar_fora, melhor_jogador_id, gols } = req.body;
  // Verifica que o usuário pertence à liga
  const { rows: [m] } = await query(
    'SELECT 1 FROM liga_usuario WHERE liga_id = $1 AND usuario_id = $2',
    [liga_id, req.usuario.sub]);
  if (!m) return res.status(403).json({ erro: 'Você não participa desta liga' });
  try {
    const palpite = await withTransaction(async (c) => {
      const { rows: [p] } = await c.query(
        `INSERT INTO palpite (usuario_id, liga_id, jogo_id, placar_casa, placar_fora, melhor_jogador_id)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (usuario_id, liga_id, jogo_id) DO UPDATE SET
           placar_casa = EXCLUDED.placar_casa, placar_fora = EXCLUDED.placar_fora,
           melhor_jogador_id = EXCLUDED.melhor_jogador_id, atualizado_em = now()
         RETURNING *`,
        [req.usuario.sub, liga_id, jogo_id, placar_casa, placar_fora, melhor_jogador_id || null]);
      await c.query('DELETE FROM palpite_gol WHERE palpite_id = $1', [p.id]);
      for (const g of (gols || [])) {
        await c.query(
          'INSERT INTO palpite_gol (palpite_id, jogador_id, qtd_gols) VALUES ($1,$2,$3)',
          [p.id, g.jogador_id, g.qtd_gols]);
      }
      return p;
    });
    res.status(201).json(palpite);
  } catch (e) {
    res.status(400).json({ erro: e.message }); // ex.: jogo já começou
  }
});


// Excluir liga (apenas o dono ou um admin)
r.delete('/ligas/:id', async (req, res) => {
  const { rows: [l] } = await query('SELECT dono_id FROM liga WHERE id = $1', [req.params.id]);
  if (!l) return res.status(404).json({ erro: 'Liga nao encontrada' });
  const { rows: [u] } = await query('SELECT admin FROM usuario WHERE id = $1', [req.usuario.sub]);
  if (l.dono_id !== req.usuario.sub && !(u && u.admin))
    return res.status(403).json({ erro: 'Apenas o dono ou um admin pode excluir a liga' });
  await query('DELETE FROM liga WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

export default r;
