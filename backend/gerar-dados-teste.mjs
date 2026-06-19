// =====================================================================
// Carga FICTICIA de teste: 3 usuarios ficticios com palpites aleatorios.
// LIMPO e RE-EXECUTAVEL: apaga "Liga Teste" antiga, recria, e gera
// palpites aleatorios + resultados (admin) para alimentar o ranking.
//   Usuarios:  joao@spack.com / joao123
//              maria@spack.com / maria123
//              pedro@spack.com / pedro123
//   Uso: com o bolao aberto, rode:  node gerar-dados-teste.mjs
// =====================================================================
const B = process.env.SPACK_URL || 'http://localhost:3000';
const N_JOGOS = 12;
const USERS = [
  { nome: 'João',  email: 'joao@spack.com',  senha: 'joao123',  tel: '+5581988880001' },
  { nome: 'Maria', email: 'maria@spack.com', senha: 'maria123', tel: '+5581988880002' },
  { nome: 'Pedro', email: 'pedro@spack.com', senha: 'pedro123', tel: '+5581988880003' },
];

const j = async (m, p, tok, body) => {
  const r = await fetch(B + p, { method: m,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  let d = null; try { d = await r.json(); } catch {}
  return { s: r.status, d };
};
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];
async function login(email, senha) {
  const r = await j('POST', '/api/auth/login', null, { email, senha });
  if (r.s !== 200) throw new Error('login falhou ' + email);
  return r.d.tokens.access;
}
async function ensureUser(u) {
  const r = await j('POST', '/api/auth/registrar', null, { nome: u.nome, email: u.email, telefone: u.tel, senha: u.senha });
  return r.s === 201 ? r.d.tokens.access : await login(u.email, u.senha);
}

(async () => {
  try { await fetch(B + '/health'); }
  catch { console.error('\n[ERRO] O bolao nao esta rodando. Abra o iniciar-spack.bat primeiro.\n'); process.exit(1); }

  console.log('Entrando como admin...');
  const admTok = await login('admin@spack.com', 'admin123');

  console.log('Criando/entrando os 3 usuarios ficticios...');
  for (const u of USERS) u.tok = await ensureUser(u);

  const camp = (await j('GET', '/api/feed/campeonato', admTok)).d;

  // LIMPEZA: apaga "Liga Teste" de execucoes anteriores (admin pode excluir qualquer liga)
  const fontes = [admTok, ...USERS.map(u => u.tok)];
  const ids = new Set();
  for (const tk of fontes) {
    const ls = (await j('GET', '/api/minhas-ligas', tk)).d || [];
    ls.filter(l => l.nome === 'Liga Teste').forEach(l => ids.add(l.id));
  }
  for (const id of ids) await j('DELETE', '/api/ligas/' + id, admTok);
  if (ids.size) console.log('Removidas ' + ids.size + ' "Liga Teste" antiga(s).');

  console.log('Criando a liga "Liga Teste" (dono: João)...');
  const liga = (await j('POST', '/api/ligas', USERS[0].tok, { campeonato_id: camp.id, nome: 'Liga Teste' })).d;
  for (const u of USERS.slice(1)) await j('POST', '/api/ligas/entrar', u.tok, { codigo_convite: liga.codigo_convite });

  // jogos deterministicos: os N mais proximos que ainda aceitam palpite (>1h)
  const limite = Date.now() + 3700 * 1000;
  const todos = (await j('GET', `/api/feed/jogos?campeonato_id=${camp.id}&liga_id=${liga.id}`, admTok)).d;
  const jogos = todos.filter(g => new Date(g.data_hora).getTime() > limite)
                     .sort((a, b) => new Date(a.data_hora) - new Date(b.data_hora))
                     .slice(0, N_JOGOS);
  console.log(`Usando ${jogos.length} jogos.\n`);

  const elenco = {};
  const getJog = async (tid) => (elenco[tid] = elenco[tid] || (await j('GET', `/api/feed/times/${tid}/jogadores`, admTok)).d);

  // palpites aleatorios de cada usuario
  for (const u of USERS) {
    let ok = 0;
    for (const g of jogos) {
      const casa = await getJog(g.casa_id), fora = await getJog(g.fora_id);
      const pc = rnd(4), pf = rnd(4);
      const res = await j('POST', '/api/palpites', u.tok,
        { liga_id: liga.id, jogo_id: g.id, placar_casa: pc, placar_fora: pf, melhor_jogador_id: pick([...casa, ...fora]).id, gols: [] });
      if (res.s >= 200 && res.s < 300) ok++;
    }
    console.log(`Palpites de ${u.nome}: ${ok}/${jogos.length}`);
  }

  // resultados (admin) -> apura
  console.log('\nLancando resultados e apurando...');
  let apur = 0;
  for (const g of jogos) {
    const casa = await getJog(g.casa_id), fora = await getJog(g.fora_id);
    const pc = rnd(4), pf = rnd(4);
    const res = await j('POST', '/api/resultados', admTok,
      { jogo_id: g.id, placar_casa: pc, placar_fora: pf, melhor_jogador_id: pick([...casa, ...fora]).id, gols: [] });
    if (res.s >= 200 && res.s < 300) apur++;
  }
  console.log(`Resultados apurados: ${apur}/${jogos.length}`);

  const rank = (await j('GET', `/api/ranking?escopo=campeonato&campeonato_id=${camp.id}&liga_id=${liga.id}`, admTok)).d;
  console.log('\n============== RANKING (Liga Teste) ==============');
  (rank || []).forEach(x => console.log(`  ${x.posicao}º  ${(x.nome || '').padEnd(10)} ${x.total} pts`));
  console.log('=================================================');
  console.log('\nLogins:  joao@spack.com/joao123  ·  maria@spack.com/maria123  ·  pedro@spack.com/pedro123\n');
})().catch(e => { console.error('ERRO:', e.message); process.exit(1); });
