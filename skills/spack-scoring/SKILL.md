---
name: spack-scoring
description: Gerencia a apuração e a leitura de pontos do Spack — cálculo síncrono dos pontos de cada palpite, extrato de pontos do usuário e ranking por liga, rodada, fase e campeonato. Use sempre que a tarefa envolver calcular pontuação, exibir o extrato detalhado ou montar classificações do bolão.
---

# Spack — ScoringAgent

Responsável por **calcular e expor pontos**. É acionado pelo ResultAgent (apuração) e consultado para extrato e ranking.

## Entidade
`ponto_palpite { palpite_id, pontos, det_placar_exato, det_vencedor, det_empate, det_saldo_gols, det_melhor_jogador, det_jogador_marcou, det_jogador_qtd_gols, apurado_em }`

## Lógica de apuração (síncrona, idempotente)
Para cada palpite do jogo, compara com o resultado usando a regra ativa:
1. **Placar exato** → prêmio máximo, não acumula com vencedor/empate.
2. Senão: **vencedor** OU **empate** (conforme o sinal), e **saldo de gols** se a diferença bate.
3. **Melhor jogador** se o id coincide.
4. **Gols (detalhado)**: para cada jogador palpitado que realmente marcou → pontos de "marcou"; se também acertou a quantidade → pontos extras de "quantidade".

A soma dos critérios vai em `pontos`; cada critério fica detalhado para o extrato.

## Operações e endpoints
| Operação | Rota |
|---|---|
| Extrato do usuário numa liga | `GET /api/extrato?liga_id=...` |
| Ranking | `GET /api/ranking?escopo=liga\|rodada\|fase\|campeonato&...` |

Parâmetros de ranking por escopo:
- `liga` → `liga_id`
- `rodada` → `liga_id` + `rodada`
- `fase` → `liga_id` + `fase`
- `campeonato` → `campeonato_id`

As classificações usam as views `vw_ranking_*` (somatório + RANK por posição).

## Regras invioláveis
- Cálculo **idempotente**: reapurar sobrescreve (upsert por `palpite_id`).
- O extrato mostra a **origem de cada ponto** (detalhamento por critério).
- Nunca recalcula a partir de memória — sempre lê resultado + regra do banco.

## Dependências
Lê de PredictionAgent (palpites), ResultAgent (resultados), RulesAgent (regra ativa).
