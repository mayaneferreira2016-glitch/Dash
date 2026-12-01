# Painel Top Priority 2026

Painel de gerenciamento das ações Top Priority 2026 por gerência: situação atual, evolução previsto x realizado, evolução mês a mês e lista de ações.

**Ver o painel:** https://mayaneferreira2016-glitch.github.io/Dash/

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html` | Página do painel. |
| `painel.js` | Lê o CSV, calcula os indicadores e desenha o painel. |
| `top_priority_2026.csv` | Dados das ações (separador `;`, UTF-8). Responsáveis identificados por iniciais. |

## Como atualizar

Substitua `top_priority_2026.csv` mantendo as colunas
`gerencia;top_priority;caso;frente;acao;responsavel;unidade;prazo;status;concluido` (datas em AAAA-MM-DD ou DD/MM/AAAA).

## Regras de cálculo

- Gerência = título do Top Priority (ex.: `TOP PRIORITY - HSS` → HSS).
- Ação concluída = coluna `concluido` preenchida; no prazo quando a conclusão é até o prazo.
- Atrasada = em aberto com prazo anterior à data em que o painel é aberto.
- Previsto acumulado = ações com prazo até o mês; realizado acumulado = ações concluídas até o mês.
