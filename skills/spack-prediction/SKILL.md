---
name: spack-prediction
description: Gerencia os palpites do Spack — cadastro de palpites de placar, melhor jogador e jogadores que marcarão (com quantidade de gols) para os jogos de uma liga. Use sempre que a tarefa envolver registrar, editar ou validar palpites de usuários no bolão antes do início das partidas.
---

# Spack — PredictionAgent

Responsável pelo **palpite do usuário** em cada jogo, dentro de uma liga.

## Entidades
- `palpite { id, usuario_id, liga_id, jogo_id, placar_casa, placar_fora, melhor_jogador_id }`
- `palpite_gol { palpite_id, jogador_id, qtd_gols }` — modo DETALHADO: jogador **e** quantidade

## Operação e endpoint
| Operação | Rota |
|---|---|
| Criar/editar palpite | `POST /api/palpites` |

Body:
```json
{
  "liga_id": "...", "jogo_id": "...",
  "placar_casa": 2, "placar_fora": 1,
  "melhor_jogador_id": "...",
  "gols": [ { "jogador_id": "...", "qtd_gols": 2 } ]
}
```

## Regras invioláveis
- **Bloqueio temporal**: nenhum palpite pode ser criado ou editado após `jogo.data_hora` (trigger no banco lança exceção).
- **Um palpite por (usuário, jogo, liga)** — reenvio faz upsert (atualiza o existente).
- O usuário precisa **participar da liga** (verificado antes de inserir).
- `placar_casa` e `placar_fora` ≥ 0; `qtd_gols` > 0.
- Gols e placar são independentes — o usuário pode prever artilheiros sem que a soma bata com o placar.

## Dependências
Depende de LeagueAgent (liga + participação) e TournamentAgent (jogo + jogadores). Seus dados são lidos pelo ScoringAgent.
