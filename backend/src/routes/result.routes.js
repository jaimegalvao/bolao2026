import { Router } from 'express';
import { query, withTransaction } from '../db.js';
import { autenticar, exigirAdmin } from '../auth.js';
import { apurarJogo } from '../scoring.js';

const r = Router();
r.use(autenticar);

// =================== ResultAgent ===================
// Cadastra resultado + melhor jogador + gols e APURA na mesma transação (síncrono)
r.post('/resultados', exigirAdmin, async (req, res) => {
  const { jogo_id, placar_casa, placar_fora, melhor_jogador_id, gols } = req.body;
  try {
    const out = await withTransaction(async (c) => {
      await c.query(
        `INSERT INTO resultado (jogo_id, placar_casa, placar_fora, melhor_jogador_id)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT (jogo_id) DO UPDATE SET
           placar_casa = EXCLUDED.placar_casa, placar_fora = EXCLUDED.placar_fora,
           melhor_jogador_id = EXCLUDED.melhor_jogador_id, registrado_em = now()`,
        [jogo_id, placar_casa, placar_fora, melhor_jogador_id || null]);

      await c.query('DELETE FROM resultado_gol WHERE jogo_id = $1', [jogo_id]);
      for (const g of (gols || [])) {
        await c.query(
          'INSERT INTO resultado_gol (jogo_id, jogador_id, qtd_gols) VALUES ($1,$2,$3)',
          [jogo_id, g.jogador_id, g.qtd_gols]);
      }
      await c.query("UPDATE jogo SET status = 'encerrado' WHERE id = $1", [jogo_id]);

      // APURAÇÃO SÍNCRONA — calcula pontos de todos os palpites agora
      return await apurarJogo(c, jogo_id);
    });
    res.status(201).json({ ok: true, ...out });
  } catch (e) {
    res.status(400).json({ erro: e.message });
  }
});

// =================== ScoringAgent ===================
// Extrato de pontos do usuário numa liga (jogo a jogo, com detalhamento)
r.get('/extrato', async (req, res) => {
  const { liga_id } = req.query;
  const usuario_id = req.usuario.sub;
  const { rows } = await query(`
    SELECT j.rodada, j.fase, j.data_hora,
           tc.nome AS casa, tf.nome AS fora,
           p.placar_casa AS palpite_casa, p.placar_fora AS palpite_fora,
           res.placar_casa AS real_casa, res.placar_fora AS real_fora,
           pp.pontos,
           pp.det_placar_exato, pp.det_vencedor, pp.det_empate, pp.det_saldo_gols,
           pp.det_melhor_jogador, pp.det_jogador_marcou, pp.det_jogador_qtd_gols
    FROM palpite p
    JOIN jogo j   ON j.id = p.jogo_id
    JOIN time tc  ON tc.id = j.time_casa_id
    JOIN time tf  ON tf.id = j.time_fora_id
    LEFT JOIN resultado res     ON res.jogo_id = j.id
    LEFT JOIN ponto_palpite pp  ON pp.palpite_id = p.id
    WHERE p.usuario_id = $1 AND p.liga_id = $2
    ORDER BY j.rodada, j.data_hora`,
    [usuario_id, liga_id]);
  const total = rows.reduce((s, x) => s + (x.pontos || 0), 0);
  res.json({ total, lancamentos: rows });
});

// Ranking parametrizado: ?escopo=liga|rodada|fase|campeonato
r.get('/ranking', async (req, res) => {
  const { escopo, liga_id, campeonato_id, rodada, fase } = req.query;
  let sql, params;
  switch (escopo) {
    case 'liga':
      sql = `SELECT rl.*, u.nome FROM vw_ranking_liga rl JOIN usuario u ON u.id = rl.usuario_id
             WHERE rl.liga_id = $1 ORDER BY rl.posicao`;
      params = [liga_id]; break;
    case 'rodada':
      sql = `SELECT rr.*, u.nome FROM vw_ranking_rodada rr JOIN usuario u ON u.id = rr.usuario_id
             WHERE rr.liga_id = $1 AND rr.rodada = $2 ORDER BY rr.posicao`;
      params = [liga_id, rodada]; break;
    case 'fase':
      sql = `SELECT rf.*, u.nome FROM vw_ranking_fase rf JOIN usuario u ON u.id = rf.usuario_id
             WHERE rf.liga_id = $1 AND rf.fase = $2 ORDER BY rf.posicao`;
      params = [liga_id, fase]; break;
    case 'campeonato':
      sql = `SELECT rc.*, u.nome FROM vw_ranking_campeonato rc JOIN usuario u ON u.id = rc.usuario_id
             WHERE rc.campeonato_id = $1 ORDER BY rc.posicao`;
      params = [campeonato_id]; break;
    default:
      return res.status(400).json({ erro: 'escopo deve ser: liga, rodada, fase ou campeonato' });
  }
  const { rows } = await query(sql, params);
  res.json(rows);
});

export default r;
