import jwt from 'jsonwebtoken';
import { query } from './db.js';

const SECRET = process.env.JWT_SECRET || 'troque-em-producao';

export function gerarTokens(usuario) {
  const payload = { sub: usuario.id, email: usuario.email, nome: usuario.nome };
  const access = jwt.sign(payload, SECRET, { expiresIn: '30d' });
  const refresh = jwt.sign({ sub: usuario.id }, SECRET, { expiresIn: '30d' });
  return { access, refresh };
}

// Middleware: exige Bearer token válido
export function autenticar(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ erro: 'Token ausente' });
  try {
    req.usuario = jwt.verify(token, SECRET);
    next();
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado' });
  }
}

// Middleware: exige que o usuario autenticado seja admin (consulta o banco)
export async function exigirAdmin(req, res, next) {
  try {
    const { rows: [u] } = await query('SELECT admin FROM usuario WHERE id = $1', [req.usuario.sub]);
    if (!u || !u.admin) return res.status(403).json({ erro: 'Acesso restrito a administradores' });
    next();
  } catch (e) {
    return res.status(500).json({ erro: 'Falha ao verificar permissao' });
  }
}

export { SECRET };
