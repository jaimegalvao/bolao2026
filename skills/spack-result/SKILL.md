---
name: spack-result
description: Gerencia o cadastro de resultados do Spack — placar final, melhor jogador e jogadores que fizeram gols (com quantidade). Ao registrar o resultado, dispara a apuração síncrona dos pontos. Use sempre que a tarefa envolver lançar o resultado oficial de um jogo encerrado do bolão.
---

# Spack — ResultAgent

Responsável por registrar o **resultado oficial** do jogo. Ao gravar, aciona o ScoringAgent na **mesma transação** (apuração síncrona).

## Entidades
- `resultado { jogo_id, placar_casa, placar_fora, melhor_jogador_id, registrado_em }`
- `resultado_gol { jogo_id, jogador_id, qtd_gols }`

## Operação e endpoint
| Operação | Rota |
|---|---|
| Registrar resultado + apurar | `POST /api/resultados` |

Body:
```json
{
  "jogo_id": "...",
  "placar_casa": 3, "placar_fora": 0,
  "melhor_jogador_id": "...",
  "gols": [ { "jogador_id": "...", "qtd_gols": 2 }, { "jogador_id": "...", "qtd_gols": 1 } ]
}
```

## Fluxo (tudo numa transação)
1. Upsert do resultado e dos gols.
2. Marca o jogo como `encerrado`.
3. Chama `apurarJogo()` → calcula pontos de **todos os palpites** do jogo e grava o extrato.

## Regras invioláveis
- Jogadores informados devem pertencer aos times do jogo.
- Relançar o resultado **reapura** os pontos (idempotente — sobrescreve).
- Exige uma regra de pontos ativa no campeonato; sem ela, a transação falha e nada é gravado.

## Dependências
Depende de TournamentAgent (jogo/jogadores) e RulesAgent (regra ativa). Aciona o ScoringAgent.
