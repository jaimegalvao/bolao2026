import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { query } from '../db.js';
import { gerarTokens } from '../auth.js';

const r = Router();

// Cadastro de usuário: nome, email, telefone, senha
r.post('/registrar', async (req, res) => {
  const { nome, email, telefone, senha } = req.body;
  if (!nome || !email || !telefone || !senha)
    return res.status(400).json({ erro: 'nome, email, telefone e senha são obrigatórios' });
  try {
    const hash = await bcrypt.hash(senha, 12);
    const { rows: [u] } = await query(
      `INSERT INTO usuario (nome, email, telefone, senha_hash)
       VALUES ($1,$2,$3,$4) RETURNING id, nome, email, telefone, admin`,
      [nome, email, telefone, hash]);
    res.status(201).json({ usuario: u, tokens: gerarTokens(u) });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'E-mail já cadastrado' });
    if (e.code === '23514') return res.status(400).json({ erro: 'Telefone ou nome inválido' });
    res.status(500).json({ erro: 'Falha ao registrar' });
  }
});

// Login
r.post('/login', async (req, res) => {
  const { email, senha } = req.body;
  const { rows: [u] } = await query('SELECT * FROM usuario WHERE email = $1', [email]);
  if (!u || !(await bcrypt.compare(senha, u.senha_hash)))
    return res.status(401).json({ erro: 'Credenciais inválidas' });
  res.json({
    usuario: { id: u.id, nome: u.nome, email: u.email, telefone: u.telefone, admin: u.admin },
    tokens: gerarTokens(u),
  });
});

// Esqueci a senha — gera token (em produção: enviar por e-mail)
r.post('/esqueci-senha', async (req, res) => {
  const { email } = req.body;
  const { rows: [u] } = await query('SELECT id FROM usuario WHERE email = $1', [email]);
  // Resposta sempre 200 para não revelar se o e-mail existe
  if (u) {
    const tokenCru = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(tokenCru).digest('hex');
    await query(
      `INSERT INTO token_reset_senha (usuario_id, token_hash, expira_em)
       VALUES ($1,$2, now() + interval '30 minutes')`, [u.id, tokenHash]);
    // DEV: devolve o token. PROD: remover e enviar link por e-mail.
    if (process.env.NODE_ENV !== 'production') return res.json({ ok: true, token_dev: tokenCru });
  }
  res.json({ ok: true, mensagem: 'Se o e-mail existir, enviaremos instruções.' });
});

// Redefinir senha com token
r.post('/redefinir-senha', async (req, res) => {
  const { token, nova_senha } = req.body;
  if (!token || !nova_senha) return res.status(400).json({ erro: 'token e nova_senha obrigatórios' });
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const { rows: [t] } = await query(
    `SELECT * FROM token_reset_senha
     WHERE token_hash = $1 AND usado_em IS NULL AND expira_em > now()`, [tokenHash]);
  if (!t) return res.status(400).json({ erro: 'Token inválido ou expirado' });
  const hash = await bcrypt.hash(nova_senha, 12);
  await query('UPDATE usuario SET senha_hash = $1, atualizado_em = now() WHERE id = $2',
    [hash, t.usuario_id]);
  await query('UPDATE token_reset_senha SET usado_em = now() WHERE id = $1', [t.id]);
  res.json({ ok: true });
});

export default r;
