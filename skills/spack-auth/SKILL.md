---
name: spack-auth
description: Gerencia identidade e acesso no Spack — cadastro de usuário (nome, email, telefone), login e recuperação de senha ("esqueci a senha"). Use sempre que a tarefa envolver criar conta, autenticar, gerar/validar tokens JWT, ou redefinir senha de usuários do bolão Spack.
---

# Spack — AuthAgent

Responsável por **identidade e acesso**. Não toca em campeonatos, ligas ou pontuação.

## Entidade
- `usuario { id, nome, email (único), telefone (E.164), senha_hash, criado_em }`
- `token_reset_senha { id, usuario_id, token_hash, expira_em, usado_em }`

## Operações e endpoints
| Operação | Rota | Regras |
|---|---|---|
| Cadastro | `POST /api/auth/registrar` | email único; telefone formato E.164 (`+55...`); senha com hash bcrypt (custo 12) |
| Login | `POST /api/auth/login` | compara hash; retorna JWT access (1h) + refresh (30d) |
| Esqueci a senha | `POST /api/auth/esqueci-senha` | gera token aleatório, guarda só o HASH (SHA-256), TTL 30min; responde sempre 200 (não revela se o e-mail existe) |
| Redefinir | `POST /api/auth/redefinir-senha` | token uso único e não expirado; atualiza senha_hash |

## Regras invioláveis
- Nunca armazenar senha ou token em texto puro — sempre o hash.
- Token de reset é de uso único: marcar `usado_em` ao consumir.
- Aplicar rate limit em login e esqueci-senha (proteção contra brute force).
- A resposta de "esqueci a senha" não deve revelar se o e-mail está cadastrado.

## Contrato de saída
Cadastro/login retornam `{ usuario, tokens: { access, refresh } }`.
