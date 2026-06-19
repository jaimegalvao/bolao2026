---
name: spack-rules
description: Gerencia as regras de pontuação do Spack — cadastro de regras de pontos por campeonato (quanto vale placar exato, vencedor, empate, saldo de gols, melhor jogador, jogador que marcou e quantidade de gols). Use sempre que a tarefa envolver definir, alterar ou consultar quantos pontos cada acerto vale no bolão.
---

# Spack — RulesAgent

Responsável pelas **regras de pontuação** consumidas pelo ScoringAgent na apuração.

## Entidade
`regra_pontos { id, campeonato_id, ativa, pts_placar_exato, pts_acerto_vencedor, pts_acerto_empate, pts_acerto_saldo_gols, pts_melhor_jogador, pts_jogador_marcou, pts_jogador_qtd_gols }`

## Critérios de pontuação (modo DETALHADO de gols)
| Critério | Campo | Padrão |
|---|---|---|
| Placar exato | `pts_placar_exato` | 10 |
| Acertou o vencedor | `pts_acerto_vencedor` | 5 |
| Previu e ocorreu empate | `pts_acerto_empate` | 5 |
| Acertou o saldo de gols | `pts_acerto_saldo_gols` | 3 |
| Acertou o melhor jogador | `pts_melhor_jogador` | 4 |
| Acertou que o jogador marcou | `pts_jogador_marcou` | 2 |
| Acertou QUANTOS gols o jogador fez | `pts_jogador_qtd_gols` | 3 |

## Operações e endpoints
| Operação | Rota |
|---|---|
| Cadastrar regra | `POST /api/regras` |
| Consultar regra ativa | `GET /api/campeonatos/:id/regra` |

## Regras invioláveis
- No máximo **uma regra ativa por campeonato** (índice único parcial no banco).
- Criar uma nova regra **desativa a anterior** (feito em transação).
- Placar exato é o prêmio máximo e **não acumula** com vencedor/empate (lógica no ScoringAgent).
- "Acertou quantos gols" só pontua se também acertou que o jogador marcou.

## Dependências
Depende de TournamentAgent (precisa de um campeonato). É consumida pelo ScoringAgent.
