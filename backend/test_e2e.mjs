import request from 'supertest';
import app from './src/server.js';
import { pool } from './src/db.js';

const api = request(app);
let ok = 0, fail = 0;
const check = (nome, cond, extra='') => {
  if (cond) { ok++; console.log(`  ✓ ${nome}`); }
  else { fail++; console.log(`  ✗ ${nome} ${extra}`); }
};

// helper que injeta data passada/futura
const futuro = new Date(Date.now() + 6*3600e3).toISOString();
const passado = new Date(Date.now() - 3600e3).toISOString();

try {
  console.log('\n=== LIMPEZA ===');
  await pool.query('TRUNCATE usuario, campeonato RESTART IDENTITY CASCADE');
  console.log('  banco limpo');

  console.log('\n=== 1. AUTH ===');
  let r = await api.post('/api/auth/registrar')
    .send({ nome:'Jaime', email:'jaime@spack.com', telefone:'+5581999990001', senha:'senha123' });
  check('cadastro usuário 1', r.status===201 && r.body.usuario.nome==='Jaime', JSON.stringify(r.body));
  const T1 = r.body.tokens?.access;
  const ID1 = r.body.usuario?.id;

  r = await api.post('/api/auth/registrar')
    .send({ nome:'Maria', email:'maria@spack.com', telefone:'+5581999990002', senha:'senha123' });
  const T2 = r.body.tokens?.access;
  const ID2 = r.body.usuario?.id;
  check('cadastro usuário 2', r.status===201);

  // promove Jaime a admin para poder configurar campeonato/jogos/resultados
  await pool.query("UPDATE usuario SET admin = true WHERE email = 'jaime@spack.com'");

  r = await api.post('/api/auth/registrar')
    .send({ nome:'Dup', email:'jaime@spack.com', telefone:'+5581999990003', senha:'x' });
  check('rejeita email duplicado', r.status===409, `status ${r.status}`);

  r = await api.post('/api/auth/login').send({ email:'jaime@spack.com', senha:'senha123' });
  check('login correto', r.status===200 && r.body.tokens?.access);

  r = await api.post('/api/auth/login').send({ email:'jaime@spack.com', senha:'errada' });
  check('login senha errada rejeitado', r.status===401);

  r = await api.post('/api/auth/esqueci-senha').send({ email:'maria@spack.com' });
  const resetTok = r.body.token_dev;
  check('esqueci-senha gera token', !!resetTok);
  r = await api.post('/api/auth/redefinir-senha').send({ token: resetTok, nova_senha:'nova456' });
  check('redefinir senha', r.body.ok===true);
  r = await api.post('/api/auth/login').send({ email:'maria@spack.com', senha:'nova456' });
  check('login com nova senha', r.status===200);

  const auth1 = (req) => req.set('Authorization', `Bearer ${T1}`);
  const auth2 = (req) => req.set('Authorization', `Bearer ${T2}`);

  console.log('\n=== 2. TOURNAMENT ===');
  r = await auth1(api.post('/api/campeonatos')).send({ nome:'Brasileirão', temporada:'2026' });
  const CAMP = r.body.id;
  check('cria campeonato', r.status===201 && CAMP);

  r = await auth1(api.post('/api/times')).send({ campeonato_id:CAMP, nome:'Sport' });
  const TIME_A = r.body.id;
  r = await auth1(api.post('/api/times')).send({ campeonato_id:CAMP, nome:'Náutico' });
  const TIME_B = r.body.id;
  check('cria dois times', !!TIME_A && !!TIME_B);

  r = await auth1(api.post('/api/jogadores')).send({ time_id:TIME_A, nome:'Vagner Love', posicao:'atacante', numero:9 });
  const JOG_A = r.body.id;
  r = await auth1(api.post('/api/jogadores')).send({ time_id:TIME_B, nome:'Paulo Sérgio', posicao:'atacante', numero:11 });
  const JOG_B = r.body.id;
  check('cria jogadores', !!JOG_A && !!JOG_B);

  // jogo FUTURO (permite palpite)
  r = await auth1(api.post('/api/jogos')).send({
    campeonato_id:CAMP, time_casa_id:TIME_A, time_fora_id:TIME_B,
    data_hora: futuro, rodada:1, fase:'grupos' });
  const JOGO = r.body.id;
  check('cria jogo', r.status===201 && JOGO, JSON.stringify(r.body));

  console.log('\n=== 3. RULES ===');
  r = await auth1(api.post('/api/regras')).send({
    campeonato_id:CAMP, pts_placar_exato:10, pts_acerto_vencedor:5, pts_acerto_empate:5,
    pts_acerto_saldo_gols:3, pts_melhor_jogador:4, pts_jogador_marcou:2, pts_jogador_qtd_gols:3 });
  check('cria regra de pontos', r.status===201, JSON.stringify(r.body));

  console.log('\n=== 4. LEAGUE ===');
  r = await auth1(api.post('/api/ligas')).send({ campeonato_id:CAMP, nome:'Liga dos Amigos' });
  const LIGA = r.body.id;
  const CONVITE = r.body.codigo_convite;
  check('cria liga', !!LIGA && !!CONVITE);
  r = await auth2(api.post('/api/ligas/entrar')).send({ codigo_convite: CONVITE });
  check('Maria entra na liga', r.body.ok===true);

  console.log('\n=== 5. PREDICTION ===');
  // Jaime: 2x1, melhor jogador Vagner, Vagner faz 2 gols
  r = await auth1(api.post('/api/palpites')).send({
    liga_id:LIGA, jogo_id:JOGO, placar_casa:2, placar_fora:1,
    melhor_jogador_id:JOG_A, gols:[{ jogador_id:JOG_A, qtd_gols:2 }] });
  check('palpite Jaime', r.status===201, JSON.stringify(r.body));
  // Maria: 0x0
  r = await auth2(api.post('/api/palpites')).send({
    liga_id:LIGA, jogo_id:JOGO, placar_casa:0, placar_fora:0 });
  check('palpite Maria', r.status===201, JSON.stringify(r.body));

  // tenta palpitar num jogo que já começou
  r = await auth1(api.post('/api/jogos')).send({
    campeonato_id:CAMP, time_casa_id:TIME_A, time_fora_id:TIME_B,
    data_hora: passado, rodada:2, fase:'grupos' });
  const JOGO_PASSADO = r.body.id;
  r = await auth1(api.post('/api/palpites')).send({
    liga_id:LIGA, jogo_id:JOGO_PASSADO, placar_casa:1, placar_fora:0 });
  check('bloqueia palpite após início', r.status===400, `status ${r.status}`);

  console.log('\n=== 6. RESULT + APURAÇÃO SÍNCRONA ===');
  // Resultado real: 2x1, melhor jogador Vagner, Vagner fez 2 gols
  // Jaime acertou: placar exato(10) + melhor jogador(4) + marcou(2) + qtd(3) = 19
  // Maria: errou tudo = 0
  r = await auth1(api.post('/api/resultados')).send({
    jogo_id:JOGO, placar_casa:2, placar_fora:1,
    melhor_jogador_id:JOG_A, gols:[{ jogador_id:JOG_A, qtd_gols:2 }] });
  check('registra resultado + apura', r.status===201 && r.body.palpites_apurados===2, JSON.stringify(r.body));

  console.log('\n=== 7. EXTRATO ===');
  r = await auth1(api.get('/api/extrato').query({ liga_id:LIGA }));
  check('extrato Jaime total=19', r.body.total===19, `total ${r.body.total}`);
  const lanc = r.body.lancamentos?.[0];
  check('  detalhamento placar exato=10', lanc?.det_placar_exato===10);
  check('  detalhamento melhor jogador=4', lanc?.det_melhor_jogador===4);
  check('  detalhamento marcou=2 e qtd=3', lanc?.det_jogador_marcou===2 && lanc?.det_jogador_qtd_gols===3);

  r = await auth2(api.get('/api/extrato').query({ liga_id:LIGA }));
  check('extrato Maria total=0', r.body.total===0, `total ${r.body.total}`);

  console.log('\n=== 8. RANKING ===');
  r = await auth1(api.get('/api/ranking').query({ escopo:'liga', liga_id:LIGA }));
  const top = r.body[0];
  check('ranking liga: Jaime em 1º', top?.nome==='Jaime' && Number(top?.total)===19, JSON.stringify(r.body));
  r = await auth1(api.get('/api/ranking').query({ escopo:'rodada', liga_id:LIGA, rodada:1 }));
  check('ranking rodada 1 retorna dados', r.body.length===2);
  r = await auth1(api.get('/api/ranking').query({ escopo:'fase', liga_id:LIGA, fase:'grupos' }));
  check('ranking fase grupos retorna dados', r.body.length===2);
  r = await auth1(api.get('/api/ranking').query({ escopo:'campeonato', campeonato_id:CAMP }));
  check('ranking campeonato retorna dados', r.body.length===2);

  console.log('\n=== 9. REAPURAÇÃO (idempotência) ===');
  // Muda o resultado para 0x0: agora Maria acerta placar exato(10), Jaime erra tudo(0)
  r = await auth1(api.post('/api/resultados')).send({
    jogo_id:JOGO, placar_casa:0, placar_fora:0, gols:[] });
  r = await auth1(api.get('/api/extrato').query({ liga_id:LIGA }));
  check('Jaime reapurado para 0', r.body.total===0, `total ${r.body.total}`);
  r = await auth2(api.get('/api/extrato').query({ liga_id:LIGA }));
  check('Maria reapurada para 10', r.body.total===10, `total ${r.body.total}`);

} catch (e) {
  console.log('ERRO FATAL:', e.message);
  fail++;
} finally {
  console.log(`\n${'='.repeat(40)}`);
  console.log(`RESULTADO: ${ok} passaram, ${fail} falharam`);
  await pool.end();
  process.exit(fail ? 1 : 0);
}
