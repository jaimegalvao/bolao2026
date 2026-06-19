// =====================================================================
// MOTOR DE APURAÇÃO SÍNCRONA — ScoringAgent
// Executado dentro da MESMA transação que registra o resultado.
// Idempotente: reapurar sobrescreve os pontos do palpite.
// =====================================================================

// Calcula os pontos de UM palpite contra o resultado, usando a regra.
// Retorna o detalhamento por critério (alimenta o extrato).
function calcularPontosDoPalpite(palpite, golsPalpite, resultado, golsResultado, regra) {
  const det = {
    placar_exato: 0, vencedor: 0, empate: 0, saldo_gols: 0,
    melhor_jogador: 0, jogador_marcou: 0, jogador_qtd_gols: 0,
  };

  const pc = palpite.placar_casa, pf = palpite.placar_fora;
  const rc = resultado.placar_casa, rf = resultado.placar_fora;

  // 1) Placar exato (não acumula com vencedor/empate — é o prêmio máximo)
  if (pc === rc && pf === rf) {
    det.placar_exato = regra.pts_placar_exato;
  } else {
    // 2) Acertou o vencedor OU o empate
    const sinalPalpite = Math.sign(pc - pf);
    const sinalResultado = Math.sign(rc - rf);
    if (sinalPalpite === sinalResultado) {
      if (sinalResultado === 0) det.empate = regra.pts_acerto_empate;
      else det.vencedor = regra.pts_acerto_vencedor;
    }
    // 3) Acertou o saldo de gols (diferença)
    if ((pc - pf) === (rc - rf)) det.saldo_gols = regra.pts_acerto_saldo_gols;
  }

  // 4) Melhor jogador
  if (palpite.melhor_jogador_id &&
      palpite.melhor_jogador_id === resultado.melhor_jogador_id) {
    det.melhor_jogador = regra.pts_melhor_jogador;
  }

  // 5) Gols por jogador (modo DETALHADO: marcou + quantidade)
  const golsReais = new Map(golsResultado.map(g => [g.jogador_id, g.qtd_gols]));
  for (const gp of golsPalpite) {
    const reais = golsReais.get(gp.jogador_id);
    if (reais !== undefined) {
      det.jogador_marcou += regra.pts_jogador_marcou;        // acertou que marcou
      if (reais === gp.qtd_gols)
        det.jogador_qtd_gols += regra.pts_jogador_qtd_gols;  // acertou quantos
    }
  }

  const total = Object.values(det).reduce((a, b) => a + b, 0);
  return { total, det };
}

// Apura TODOS os palpites de um jogo. Recebe um client de transação.
export async function apurarJogo(client, jogoId) {
  // Regra vigente do campeonato do jogo
  const { rows: [regra] } = await client.query(`
    SELECT rp.* FROM regra_pontos rp
    JOIN jogo j ON j.campeonato_id = rp.campeonato_id
    WHERE j.id = $1 AND rp.ativa = true`, [jogoId]);
  if (!regra) throw new Error('Nenhuma regra de pontos ativa para este campeonato.');

  // Resultado + gols reais
  const { rows: [resultado] } = await client.query(
    'SELECT * FROM resultado WHERE jogo_id = $1', [jogoId]);
  if (!resultado) throw new Error('Resultado ainda não registrado.');
  const { rows: golsResultado } = await client.query(
    'SELECT jogador_id, qtd_gols FROM resultado_gol WHERE jogo_id = $1', [jogoId]);

  // Todos os palpites do jogo (em todas as ligas)
  const { rows: palpites } = await client.query(
    'SELECT * FROM palpite WHERE jogo_id = $1', [jogoId]);

  for (const palpite of palpites) {
    const { rows: golsPalpite } = await client.query(
      'SELECT jogador_id, qtd_gols FROM palpite_gol WHERE palpite_id = $1', [palpite.id]);

    const { total, det } = calcularPontosDoPalpite(
      palpite, golsPalpite, resultado, golsResultado, regra);

    // Upsert idempotente do extrato
    await client.query(`
      INSERT INTO ponto_palpite
        (palpite_id, pontos, det_placar_exato, det_vencedor, det_empate,
         det_saldo_gols, det_melhor_jogador, det_jogador_marcou, det_jogador_qtd_gols, apurado_em)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9, now())
      ON CONFLICT (palpite_id) DO UPDATE SET
        pontos = EXCLUDED.pontos,
        det_placar_exato = EXCLUDED.det_placar_exato,
        det_vencedor = EXCLUDED.det_vencedor,
        det_empate = EXCLUDED.det_empate,
        det_saldo_gols = EXCLUDED.det_saldo_gols,
        det_melhor_jogador = EXCLUDED.det_melhor_jogador,
        det_jogador_marcou = EXCLUDED.det_jogador_marcou,
        det_jogador_qtd_gols = EXCLUDED.det_jogador_qtd_gols,
        apurado_em = now()`,
      [palpite.id, total, det.placar_exato, det.vencedor, det.empate,
       det.saldo_gols, det.melhor_jogador, det.jogador_marcou, det.jogador_qtd_gols]);
  }

  return { palpites_apurados: palpites.length };
}

export { calcularPontosDoPalpite };
