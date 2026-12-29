# Painel Top Priority 2026

Apresentação executiva das ações Top Priority 2026 por gerência: resumo, previsto x realizado, situação por gerência, ritmo mensal, atrasos e adiamentos, próximos vencimentos e lista de ações. Setas do teclado trocam de slide; peças, cartões, barras e números abrem a lista das ações, e o número do caso abre no Synergi; **Apresentar** abre em tela cheia e **Salvar em PDF** imprime um slide por página.

**Ver o painel:** https://mayaneferreira2016-glitch.github.io/Dash/

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html` | Página do painel. |
| `painel.js` | Lê o CSV, calcula os indicadores e desenha o painel. |
| `marca/` | Faixa, capa e logotipos do modelo de apresentação da Albras. |
| `top_priority_2026.csv` | Dados das ações (separador `;`, UTF-8). Responsáveis identificados por iniciais. |

## Como atualizar

Com a exportação "TOP PRIORITY" do Synergi (`.xlsx`) e a data em que ela foi salva:

`python3 -I atualizacao/atualizar_top_priority.py ARQUIVO.xlsx AAAA-MM-DD`

O script atualiza `top_priority_2026.csv` e a data da base, guarda o prazo anterior das ações adiadas, troca nomes por iniciais e recusa arquivo parcial. Use `--testar` para ver o que mudaria sem gravar.

## Regras de cálculo

- Gerência = título do Top Priority (ex.: `TOP PRIORITY - HSS` → HSS).
- Ação concluída = coluna `concluido` preenchida; no prazo quando a conclusão é até o prazo.
- Atrasada = em aberto com prazo anterior à data em que o painel é aberto.
- Reprogramada = em aberto com `prazo_anterior` antes do prazo atual (comparação desde a base de 01/12/2026).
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

---

# Votação secreta

Enquete anônima em formato de urna: cada pessoa vota uma vez, ninguém vê quem votou em quê e o resultado só aparece quando o organizador revelar.

**Página:** https://mayaneferreira2016-glitch.github.io/Dash/votacao/
**Área do organizador:** https://mayaneferreira2016-glitch.github.io/Dash/votacao/#admin

| Arquivo | O que é |
| --- | --- |
| `votacao/index.html` | Página de votação (eleitores e organizador). |
| `votacao/apps-script.gs` | Back-end que guarda os votos numa planilha Google. |

## Como ativar

1. Crie uma planilha no Google Sheets, abra **Extensões > Apps Script** e cole o conteúdo de `votacao/apps-script.gs`.
2. Troque `ADMIN_KEY` por uma senha sua e salve.
3. **Implantar > Nova implantação > App da Web**, com "Executar como: Eu" e "Quem pode acessar: Qualquer pessoa". Copie a URL que termina em `/exec`.
4. Cole a URL em `SCRIPT_URL`, no início do script de `votacao/index.html`, e faça o commit.
5. Abra a página com `#admin` no final, entre com a senha, crie a votação e mande o link sem `#admin` para os eleitores.

## Sigilo e limites

- A planilha guarda só o código da votação e a opção, em posição aleatória: sem nome, e-mail ou horário.
- A contagem por opção só é enviada pela planilha depois da revelação.
- O "um voto por pessoa" é controlado por navegador. Quem trocar de aparelho ou limpar os dados do navegador consegue votar de novo.

---

# Checklist de Homologação Ambiental

App de checklist para qualificação ambiental de proponentes à destinação final de resíduos (critérios Albras, versão Agosto/2024), em cinco etapas: pré-homologação, avaliação documental, avaliação de campo, painel visual e parecer técnico.

**Ver o app:** https://mayaneferreira2016-glitch.github.io/Dash/homologacao-ambiental/

- Cada requisito é marcado como Atende, Não atende ou Não aplica, com observação.
- O risco é calculado pela Metodologia: % de não atendimento por classificação (Obrigatório, Importante, Recomendável) e Matriz de Risco Obrigatório × Importante, que define o grau de qualificação.
- O painel mostra o andamento por etapa, o atendimento por seção, a matriz de risco e as não conformidades.
- O parecer é gerado a partir das marcações e pode ser editado; a planilha completa sai em Excel.

Nesta cópia do GitHub as avaliações ficam salvas só no navegador de quem usa, e o parecer sai no modelo padrão. A versão com salvamento compartilhado e parecer redigido por IA é mantida no Claude.

---

# Gestão da Gerência de Meio Ambiente

Plataforma da carteira de atividades da equipe: gráficos de rotina e de frentes por pessoa, filtros por colaborador, cargo e frente, situação do cadastro, catálogo editável e histórico de alterações. O controle de entregas (tarefas, prazos, calendário e desempenho) pode ser ativado nos ajustes.

**Código:** `gestao-meio-ambiente/index.html`

O app funciona dentro do Claude, onde ficam salvos os dados da equipe. Esta pasta guarda só o código: não contém nomes, cargos nem atividades, e a página aberta pelo GitHub não mostra dados.
