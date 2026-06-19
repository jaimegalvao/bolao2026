import { calcularPontosDoPalpite } from './src/scoring.js';

const regra = {
  pts_placar_exato: 10, pts_acerto_vencedor: 5, pts_acerto_empate: 5,
  pts_acerto_saldo_gols: 3, pts_melhor_jogador: 4,
  pts_jogador_marcou: 2, pts_jogador_qtd_gols: 3,
};

let pass = 0, fail = 0;
function t(nome, got, exp) {
  if (got === exp) { pass++; }
  else { fail++; console.log(`FALHOU: ${nome} -> got ${got}, esperado ${exp}`); }
}

// 1. Placar exato: 2x1 = 2x1 -> só placar_exato (10), não soma vencedor
let r = calcularPontosDoPalpite(
  {placar_casa:2, placar_fora:1, melhor_jogador_id:null},[],
  {placar_casa:2, placar_fora:1, melhor_jogador_id:null},[], regra);
t('placar exato', r.total, 10);
t('placar exato nao soma vencedor', r.det.vencedor, 0);

// 2. Acertou vencedor + saldo: palpite 3x1 (saldo +2), real 2x0 (saldo +2) -> vencedor 5 + saldo 3 = 8
r = calcularPontosDoPalpite(
  {placar_casa:3, placar_fora:1, melhor_jogador_id:null},[],
  {placar_casa:2, placar_fora:0, melhor_jogador_id:null},[], regra);
t('vencedor + saldo', r.total, 8);

// 3. Empate previsto e ocorrido com saldo 0: palpite 1x1, real 2x2 -> empate 5 + saldo 3 = 8
r = calcularPontosDoPalpite(
  {placar_casa:1, placar_fora:1, melhor_jogador_id:null},[],
  {placar_casa:2, placar_fora:2, melhor_jogador_id:null},[], regra);
t('empate + saldo', r.total, 8);

// 4. Errou tudo: palpite 0x2, real 3x0 -> 0
r = calcularPontosDoPalpite(
  {placar_casa:0, placar_fora:2, melhor_jogador_id:null},[],
  {placar_casa:3, placar_fora:0, melhor_jogador_id:null},[], regra);
t('errou tudo', r.total, 0);

// 5. Melhor jogador certo
r = calcularPontosDoPalpite(
  {placar_casa:1, placar_fora:0, melhor_jogador_id:'jX'},[],
  {placar_casa:5, placar_fora:0, melhor_jogador_id:'jX'},[], regra);
t('melhor jogador (vencedor 5 + saldo nao + mj 4)=9', r.total, 9);

// 6. Gols detalhado: palpite jogador A com 2 gols. Real: A fez 2 -> marcou 2 + qtd 3 = 5 (+ placar etc)
r = calcularPontosDoPalpite(
  {placar_casa:2, placar_fora:0, melhor_jogador_id:null},[{jogador_id:'A', qtd_gols:2}],
  {placar_casa:2, placar_fora:0, melhor_jogador_id:null},[{jogador_id:'A', qtd_gols:2}], regra);
// placar exato 10 + marcou 2 + qtd 3 = 15
t('gols detalhado acertou qtd', r.total, 15);

// 7. Gols: acertou que marcou mas errou qtd: palpite A=1, real A=3 -> marcou 2, qtd 0
r = calcularPontosDoPalpite(
  {placar_casa:3, placar_fora:0, melhor_jogador_id:null},[{jogador_id:'A', qtd_gols:1}],
  {placar_casa:3, placar_fora:0, melhor_jogador_id:null},[{jogador_id:'A', qtd_gols:3}], regra);
// placar exato 10 + marcou 2 = 12
t('gols acertou jogador errou qtd', r.total, 12);

// 8. Gols: palpitou jogador que nao marcou -> 0 nesse criterio
r = calcularPontosDoPalpite(
  {placar_casa:1, placar_fora:0, melhor_jogador_id:null},[{jogador_id:'Z', qtd_gols:1}],
  {placar_casa:1, placar_fora:0, melhor_jogador_id:null},[{jogador_id:'A', qtd_gols:1}], regra);
// placar exato 10, gols Z errado = 0 -> 10
t('gols jogador errado', r.total, 10);

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
