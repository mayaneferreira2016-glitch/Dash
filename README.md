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

---

# Indicadores Táticos · Pilar Segurança 2026

Reporte mensal por gerência dos indicadores táticos de segurança: Ações de FRWOC, Ações de Incidentes e Ações de Top Priority implementadas no prazo, e Matriz da Liderança. Inclui visão geral do mês, evolução no ano, análise com justificativas e detalhes dos desvios.

**Ver o relatório:** https://mayaneferreira2016-glitch.github.io/Dash/indicadores-taticos/

Os dados ficam embutidos no próprio `indicadores-taticos/index.html` (bloco `<script id="data">`). Esta é uma cópia somente leitura; a versão editável é mantida no Claude.

---

# Eficácia das Ações Estruturantes de FRWOC

App de acompanhamento dos checks de eficácia das ações estruturantes de FRWOC por gerência: eficácia global e entre avaliadas, avanço dos checks, prioridades, lista de ações com filtros e busca, e conciliação com a base do Synergi.

**Ver o app:** https://mayaneferreira2016-glitch.github.io/Dash/eficacia-frwoc/

Cópia somente leitura; a versão editável é mantida no Claude.
