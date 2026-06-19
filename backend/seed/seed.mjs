// =====================================================================
// SEED RUNNER — Copa do Mundo 2026 (dados REAIS)
// 48 selecoes (ordem oficial), 144 jogadores, 72 jogos da fase de grupos
// com datas/horarios por rodada e RESULTADOS REAIS da 1a rodada
// (fonte: placar.com.br). Os jogos com resultado entram como 'encerrado'.
// Idempotente: limpa o campeonato "Copa do Mundo 2026" antes de recriar.
// =====================================================================
import { pool, withTransaction } from '../src/db.js';
import { GRUPOS, DATAS, HORARIOS, RESULTADOS, MELHORES } from './copa2026.data.js';
import { SQUADS } from './squads.js';

// Confrontos oficiais por rodada (indices 0..3 = posicoes 1..4 do grupo):
// R1: 1x2, 3x4 | R2: 1x3, 4x2 | R3: 4x1, 2x3
const CONFRONTOS = [
  { rodada: 1, jogos: [[0, 1], [2, 3]] },
  { rodada: 2, jogos: [[0, 2], [3, 1]] },
  { rodada: 3, jogos: [[3, 0], [1, 2]] },
];

async function run() {
  console.log('Conectando ao banco...');
  await withTransaction(async (c) => {
    await c.query("DELETE FROM campeonato WHERE nome = 'Copa do Mundo 2026'");

    const { rows: [camp] } = await c.query(
      `INSERT INTO campeonato (nome, temporada, status)
       VALUES ('Copa do Mundo 2026','2026','em_andamento') RETURNING id`);
    const campId = camp.id;
    console.log('Campeonato criado:', campId);

    await c.query(`INSERT INTO regra_pontos (campeonato_id) VALUES ($1)`, [campId]);

    // Times + jogadores
    const timeId = {};
    let nJog = 0;
    for (const [grupo, times] of Object.entries(GRUPOS)) {
      for (const t of times) {
        const { rows: [time] } = await c.query(
          `INSERT INTO time (campeonato_id, nome) VALUES ($1,$2) RETURNING id`,
          [campId, `${t.nome} (Grupo ${grupo})`]);
        timeId[t.nome] = time.id;
        const elenco = SQUADS[t.nome];
        if (elenco) {
          for (const [jn, pos] of elenco) {
            await c.query(`INSERT INTO jogador (time_id, nome, posicao, numero) VALUES ($1,$2,$3,NULL)`, [time.id, jn, pos]);
            nJog++;
          }
        } else {
          for (const [jn, pos, num] of t.jogadores) {
            await c.query(`INSERT INTO jogador (time_id, nome, posicao, numero) VALUES ($1,$2,$3,$4)`, [time.id, jn, pos, num]);
            nJog++;
          }
        }
      }
    }
    console.log(`Times: ${Object.keys(timeId).length} | Jogadores: ${nJog}`);

    // Jogos + resultados reais (rodada 1)
    let nJogos = 0, nResult = 0, nAbertos = 0, nMelhores = 0;
    for (const [grupo, times] of Object.entries(GRUPOS)) {
      const datas = DATAS[grupo];
      for (const { rodada, jogos } of CONFRONTOS) {
        const dia = datas[rodada - 1];
        for (let i = 0; i < jogos.length; i++) {
          const [a, b] = jogos[i];
          const casa = times[a].nome, fora = times[b].nome;
          const dataHora = new Date(`${dia}T${HORARIOS[i]}:00-03:00`);
          const res = RESULTADOS[grupo] && RESULTADOS[grupo][rodada] && RESULTADOS[grupo][rodada][i];
          const status = res ? 'encerrado' : 'agendado';
          const { rows: [jogo] } = await c.query(
            `INSERT INTO jogo (campeonato_id, time_casa_id, time_fora_id, data_hora, rodada, fase, status)
             VALUES ($1,$2,$3,$4,$5,'grupos',$6) RETURNING id`,
            [campId, timeId[casa], timeId[fora], dataHora.toISOString(), rodada, status]);
          nJogos++;
          if (res) {
            // melhor da partida (se conhecido): garante o jogador no elenco do time
            const mot = MELHORES[grupo] && MELHORES[grupo][rodada] && MELHORES[grupo][rodada][i];
            let melhorId = null;
            if (mot) {
              const tId = timeId[mot.time];
              let q = await c.query('SELECT id FROM jogador WHERE time_id=$1 AND nome=$2', [tId, mot.nome]);
              if (!q.rows.length) {
                q = await c.query('INSERT INTO jogador (time_id,nome,posicao,numero) VALUES ($1,$2,$3,NULL) RETURNING id', [tId, mot.nome, mot.pos || null]);
                nJog++;
              }
              melhorId = q.rows[0].id;
              nMelhores++;
            }
            await c.query(
              `INSERT INTO resultado (jogo_id, placar_casa, placar_fora, melhor_jogador_id) VALUES ($1,$2,$3,$4)`,
              [jogo.id, res[0], res[1], melhorId]);
            nResult++;
          } else nAbertos++;
        }
      }
    }
    console.log(`Jogos: ${nJogos} | resultados: ${nResult} | melhor da partida: ${nMelhores} | abertos: ${nAbertos}`);
    return campId;
  });
  console.log('\nSeed concluido com sucesso.');
}

run()
  .then(() => pool.end())
  .catch((e) => { console.error('ERRO no seed:', e.message); pool.end(); process.exit(1); });
