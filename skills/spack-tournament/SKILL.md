---
name: spack-tournament
description: Gerencia a estrutura esportiva do Spack — cadastro de campeonato, times, jogadores e jogos do campeonato. Use sempre que a tarefa envolver criar ou consultar campeonatos, times, elencos de jogadores, ou a tabela/agenda de partidas do bolão Spack.
---

# Spack — TournamentAgent

Responsável pela **estrutura esportiva**: campeonato → times → jogadores, e os jogos entre times.

## Entidades
- `campeonato { id, nome, temporada, status[criado|em_andamento|encerrado] }`
- `time { id, campeonato_id, nome, escudo_url }`
- `jogador { id, time_id, nome, posicao, numero }`
- `jogo { id, campeonato_id, time_casa_id, time_fora_id, data_hora, rodada, fase, status }`

## Operações e endpoints (todos exigem JWT)
| Operação | Rota |
|---|---|
| Criar campeonato | `POST /api/campeonatos` |
| Listar campeonatos | `GET /api/campeonatos` |
| Criar time | `POST /api/times` |
| Listar times | `GET /api/campeonatos/:id/times` |
| Criar jogador | `POST /api/jogadores` |
| Listar jogadores | `GET /api/times/:id/jogadores` |
| Criar jogo | `POST /api/jogos` |
| Listar jogos | `GET /api/campeonatos/:id/jogos` |

## Regras invioláveis
- Um jogo só pode ocorrer entre times do **mesmo campeonato** (validado por trigger no banco).
- Time da casa ≠ time visitante.
- Jogador pertence a exatamente um time; número único dentro do time (1–99).
- `rodada` e `fase` são obrigatórias no jogo (alimentam o ranking por rodada/fase depois).
- Fases válidas: grupos, oitavas, quartas, semi, final, rodada_unica.

## Dependências
Não depende de outros agentes. É pré-requisito de RulesAgent, LeagueAgent, PredictionAgent e ResultAgent.
