---
name: spack-league
description: Gerencia as ligas do Spack — cadastro de ligas e inclusão de usuários nelas via código de convite. Use sempre que a tarefa envolver criar ligas de um campeonato, convidar/adicionar participantes, ou listar as ligas de um usuário no bolão.
---

# Spack — LeagueAgent

Responsável pela **comunidade**: agrupa usuários em ligas dentro de um campeonato. É o que torna o Spack multiusuário (palpites comparáveis entre pessoas).

## Entidades
- `liga { id, campeonato_id, nome, dono_id, codigo_convite }`
- `liga_usuario { liga_id, usuario_id, papel[dono|membro], entrou_em }`

## Operações e endpoints (exigem JWT)
| Operação | Rota |
|---|---|
| Criar liga | `POST /api/ligas` |
| Entrar via convite | `POST /api/ligas/entrar` (body: `codigo_convite`) |
| Minhas ligas | `GET /api/minhas-ligas` |

## Regras invioláveis
- A liga está atrelada a **um campeonato**.
- O dono entra automaticamente como `papel = 'dono'` (trigger no banco).
- `codigo_convite` é único e gerado automaticamente.
- Um usuário só pode **palpitar em ligas que participa** (validado pelo PredictionAgent).

## Dependências
Depende de TournamentAgent (campeonato) e AuthAgent (usuários). Pré-requisito do PredictionAgent.
