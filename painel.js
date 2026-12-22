/* Apresentação Top Priority 2026: lê top_priority_2026.csv (separador ; ou ,) e monta os slides.
   Colunas: gerencia;top_priority;caso;frente;acao;responsavel;unidade;prazo;status;concluido;prazo_anterior
   Datas em AAAA-MM-DD (ou DD/MM/AAAA). Concluída = "concluido" preenchido. Reprogramada = em aberto com "prazo_anterior" antes do prazo. */
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const MESL = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const pct = v => (v === 1 ? '100' : (v * 100).toFixed(1).replace('.', ',')) + '%';
const HOJE = new Date(), hoje = iso(HOJE), hm = hoje.slice(0, 7);
const LIM = iso(new Date(HOJE.getTime() + 30 * 864e5));
const st = { g: '', q: '', s: 'open', i: 0 };
let ROWS = [], FONTE = '';

function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function fmt(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '—'; }
function mlabel(k) { const [y, m] = k.split('-'); return MES[+m - 1] + '/' + y.slice(2); }
function days(a, b) { return Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5); }
function normDate(v) {
  v = String(v || '').trim(); if (!v || /no val/i.test(v)) return '';
  let m = v.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  return '';
}

/* ---------- CSV ---------- */
function parseCSV(txt) {
  txt = txt.replace(/^﻿/, '');
  const first = txt.split(/\r?\n/)[0], sep = (first.split(';').length >= first.split(',').length) ? ';' : ',';
  const out = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(f); out.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); out.push(row); }
  const head = out.shift().map(h => h.trim().toLowerCase());
  const ix = k => head.indexOf(k);
  return out.filter(r => r.some(x => x.trim())).map(r => {
    const g = k => (ix(k) >= 0 ? (r[ix(k)] || '').trim() : '');
    return { gerencia: g('gerencia') || g('top_priority'), caso: g('caso'), frente: g('frente') || 'Outras', acao: g('acao'),
      resp: g('responsavel'), prazo: normDate(g('prazo')), status: g('status'), concl: normDate(g('concluido')), ant: normDate(g('prazo_anterior')) };
  });
}

/* ---------- regras ---------- */
const late = r => !r.concl && r.prazo && r.prazo < hoje;
const rep = r => !r.concl && r.ant && r.ant < r.prazo;
const kind = r => r.concl ? 'done' : late(r) ? 'late' : rep(r) ? 'rep' : 'open';
const COR = { done: '--done', open: '--open', rep: '--rep', late: '--late' };
const NOME = { done: 'Concluída', open: 'No prazo', rep: 'Reprogramada', late: 'Atrasada' };
const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const dm = d => fmt(d).slice(0, 5);
const byPrazo = (a, b) => (a.prazo || '9').localeCompare(b.prazo || '9');
const curtoG = g => g.replace(/\s*\(.*\)/, '');
const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
const gerencias = () => [...new Set(ROWS.map(r => r.gerencia))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
function stats(L) {
  const c = L.filter(r => r.concl), o = L.filter(r => !r.concl).sort(byPrazo), k = x => o.filter(r => kind(r) === x).length;
  const adi = c.filter(r => r.prazo).map(r => days(r.concl, r.prazo));
  return { n: L.length, c: c.length, o: o.length, late: k('late'), rep: k('rep'), ok: k('open'), p: L.length ? c.length / L.length : 0,
    due: L.filter(r => r.prazo && r.prazo <= hoje).length, dueAnt: L.filter(r => { const d = rep(r) ? r.ant : r.prazo; return d && d <= hoje; }).length,
    ont: c.filter(r => !r.prazo || r.concl <= r.prazo).length, adi: adi.length ? Math.round(adi.reduce((a, b) => a + b, 0) / adi.length) : 0,
    soon: o.filter(r => r.prazo >= hoje && r.prazo <= LIM), next: o[0]?.prazo, last: o[o.length - 1]?.prazo };
}
function range(a, b) { const out = []; let [y, m] = a.split('-').map(Number); for (;;) { const k = y + '-' + String(m).padStart(2, '0'); if (k > b) return out; out.push(k); if (++m > 12) { m = 1; y++; } } }
function prevM(k) { const [y, m] = k.split('-').map(Number); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); }

/* O Synergi exporta em maiúsculas: passa para frase, preservando siglas e códigos. */
const SIGLA = /^(ART|ARTS|ARI|HSS|HSE|PTM|PTMS|PTG|GLP|LGP|MOC|NI|PRO|SAP|OCH|OCHS|IA|FAC|GP|NR|WOC|AMPCO|II|III|IV)$/;
function frase(t) {
  t = t.replace(/\s+/g, ' ').replace(/ ,/g, ',').trim();
  const L = t.replace(/[^A-Za-zÀ-ú]/g, ''); if (L.replace(/[^A-ZÀ-Ú]/g, '').length < L.length * .7) return t.charAt(0).toUpperCase() + t.slice(1);
  t = t.split(' ').map((w, i, a) => { const n = w.replace(/[^A-Za-zÀ-úÇç0-9]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/\d/.test(w) || SIGLA.test(n) || /^\(OM\)/.test(w) || (n === 'I' && /^OCH/.test(a[i - 1] || ''))) return w;
    if (/^(ALBRAS|SYNERGI|RAMBASE|CAPEX|STORMWATER|OMEGA|TEAMS)$/.test(n)) return n === 'CAPEX' ? w.replace('CAPEX', 'CapEx') : w[0] + w.slice(1).toLowerCase();
    return w.toLowerCase(); }).join(' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function curta(r) {
  let t = r.acao.replace(new RegExp('^' + r.frente.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*-?\\s*', 'i'), '');
  t = t.replace(/^(-\s*)?SEGURAN[ÇC]A DO TRABALHO\s*-\s*/i, '');
  return frase(t || r.acao);
}
const SYN = 'https://hydro.synergilife.dnv.com/case/';
const caso = r => /^\d+$/.test(r.caso) ? `<a class="cs num" href="${SYN}${r.caso}" target="_blank" rel="noopener" title="Abrir o caso ${r.caso} no Synergi">${r.caso}</a>` : esc(r.caso);
/* Todo elemento com data-o abre a lista das ações que ele representa. */
let OPEN = [];
const op = (t, R) => R.length ? `data-o="${OPEN.push([t, R]) - 1}"` : 'disabled';
const acao = r => `<div class="cl" title="${esc(r.acao)}"><b>${esc(r.frente)}:</b> ${esc(curta(r))}</div>`;
const tag = r => `<span class="st" style="--c:var(${COR[kind(r)]})">${NOME[kind(r)]}</span>`;
const key = ks => `<div class="key">${ks.map(([c, t]) => `<span><i style="--c:${c}"></i>${t}</span>`).join('')}</div>`;

/* ---------- slides ---------- */
function build() {
  const L = ROWS.filter(r => !st.g || r.gerencia === st.g), S = stats(L), open = L.filter(r => !r.concl).sort(byPrazo);
  const dim = st.g ? 'frente' : 'gerencia', um = st.g ? 'frente' : 'gerência', uns = st.g ? 'frentes' : 'gerências';
  const G = [...new Set(L.map(r => r[dim]))].map(g => { const R = L.filter(r => r[dim] === g); return { g, R, ...stats(R) }; }).sort((a, b) => b.p - a.p || b.n - a.n);
  const gap = S.c - S.due, gapA = S.c - S.dueAnt, R = open.filter(rep), A = open.filter(late);
  const venc = R.filter(r => r.ant < hoje).length;
  const cm = L.filter(r => r.concl.slice(0, 7) === hm).length, cp = L.filter(r => r.concl.slice(0, 7) === prevM(hm)).length;
  const mes = MESL[+hm.slice(5) - 1], mesP = MESL[+prevM(hm).slice(5) - 1];
  const ritmo = g => g > 0 ? `${pl(g, 'ação', 'ações')} à frente do previsto` : g < 0 ? `${pl(-g, 'ação', 'ações')} atrás do previsto` : 'em linha com o previsto';
  const full = G.filter(o => !o.o), top2 = [...G].sort((a, b) => b.o - a.o).filter(o => o.o).slice(0, 2), t2 = top2.reduce((a, o) => a + o.o, 0);
  const conc = !t2 ? '' : t2 === S.o ? `${S.o === 1 ? 'A única ação em aberto está' : `As ${S.o} ações em aberto estão`} em ${lista(top2.map(o => esc(curtoG(o.g))))}` : `${lista(top2.map(o => esc(curtoG(o.g))))} ${top2.length > 1 ? 'concentram' : 'concentra'} ${t2} das ${S.o} ações em aberto`;
  const fimMes = iso(new Date(HOJE.getFullYear(), HOJE.getMonth() + 1, 0)), vm = open.filter(r => r.prazo >= hoje && r.prazo <= fimMes).length;
  OPEN = [];
  const out = [], slide = (h, sub, body, cls = '') => out.push(`<section class="s ${cls}" aria-label="Slide ${out.length + 1}"><div class="hd"><h2><span>${h}</span></h2>${sub ? `<p class="sub">${sub}</p>` : ''}</div>${body}<div class="ft"><span>Top Priority 2026${st.g ? ', ' + esc(st.g) : ''}. Fonte: ${esc(FONTE)}. Posição em ${fmt(hoje)}</span><span class="num">${out.length + 1}</span></div></section>`);

  // 1. capa
  out.push(`<section class="s cover" aria-label="Capa"><p class="k">RELATÓRIO EXECUTIVO</p><h1>Top Priority 2026</h1><p class="r">${st.g ? 'Resultados: ' + esc(st.g) : 'Resultados das ações de segurança por gerência'}</p><p class="d">${mes[0].toUpperCase() + mes.slice(1)} de ${hoje.slice(0, 4)}</p><p class="f">Posição em ${fmt(hoje)}. Fonte: ${esc(FONTE)}</p><p class="au"><b>Mayane Ferreira</b><br>Analista de Qualidade - PMO HSE</p><img src="marca/logo.jpg" alt="Albras"></section>`);

  // 2. resumo
  const pa = [], pb = [], pc = [];
  if (full.length) pa.push(`${lista(full.map(o => esc(curtoG(o.g))))} ${full.length > 1 ? 'concluíram' : 'concluiu'} 100% das ações.`);
  if (S.c) pa.push(S.ont === S.c ? `Todas as ${S.c} conclusões ocorreram dentro do prazo, em média ${S.adi} dias antes.` : `${S.ont} das ${S.c} conclusões ocorreram dentro do prazo.`);
  if (A.length) pb.push(`${pl(A.length, 'ação atrasada', 'ações atrasadas')}: ${esc(curtoG(A[0].gerencia))}, ${esc(A[0].frente)}, há ${pl(days(A[0].prazo, hoje), 'dia', 'dias')}${A.length > 1 ? ' (a mais antiga)' : ''}.`);
  if (R.length) pb.push(`${pl(R.length, 'ação teve', 'ações tiveram')} o prazo adiado${venc ? `; ${venc === R.length ? (venc === 1 ? 'ela já estaria vencida' : 'todas já estariam vencidas') : venc + ' já estariam vencidas'} pelo prazo anterior` : ''}.`);
  if (cm < cp) pb.push(`Ritmo menor: ${pl(cm, 'conclusão', 'conclusões')} em ${mes}, contra ${cp} em ${mesP}.`);
  if (!pb.length) pb.push('Nenhuma ação atrasada ou reprogramada.');
  if (vm) pc.push(`${pl(vm, 'ação vence', 'ações vencem')} até ${dm(fimMes)}.`);
  if (S.soon.length) pc.push(`${pl(S.soon.length, 'ação vence', 'ações vencem')} nos próximos 30 dias.`);
  if (conc) pc.push(conc + '.');
  if (!pc.length) pc.push(S.o ? `Próximo prazo: ${fmt(S.next)}.` : 'Todas as ações foram concluídas.');
  slide(`${S.c} de ${S.n} ações concluídas, ${ritmo(gap)}${S.late ? `, com ${pl(S.late, 'atrasada', 'atrasadas')}` : ' e sem atrasos'}`, 'Clique em um cartão para ver as ações por trás do número.', `<div class="body"><div class="kp num">${[['TOTAL DE AÇÕES', S.n, 'Base consolidada'], ['CONCLUÍDAS', S.c, S.ont === S.c ? 'Todas no prazo' : `${S.ont} no prazo`, '--navy', '--ok'], ['EM ABERTO', S.o, `${R.length} com prazo adiado`], ['ATRASADAS', S.late, S.late ? 'Prazo vencido' : 'Nenhum prazo vencido', S.late ? '--late' : '--navy', S.late ? '--late' : '--ink'], ['AÇÕES CONCLUÍDAS NO ANO', pct(S.p), `Previsto até hoje: ${pct(S.n ? S.due / S.n : 0)}`, '--navy', '--navy']].map(([t, v, n, c, k], i) => `<button ${op(['Todas as ações', 'Ações concluídas', 'Ações em aberto', 'Ações atrasadas', 'Ações concluídas'][i], [L, L.filter(r => r.concl), open, A, L.filter(r => r.concl)][i])} style="--c:var(${c || '--navy'});--v:var(${k || '--ink'})"><span>${t}</span><b>${v}</b><small>${n}</small></button>`).join('')}</div>
    <div class="cols">${[['O que avançou', pa, '--ok'], ['O que exige atenção', pb, '--late'], ['O que vem agora', pc, '--ink']].map(([t, p, c]) => `<div style="--c:var(${c})"><h3>${t}</h3>${p.map(x => `<p>${x}</p>`).join('')}</div>`).join('')}</div></div>`);

  // 3. mapa: uma peça por ação
  const ord = { done: 0, late: 1, rep: 2, open: 3 };
  slide(`Cada peça é uma ação: ${S.c} prontas, ${S.o} por concluir`, 'Clique em uma peça para ver a ação e abrir o caso no Synergi.', `<div class="body map"><div class="ing">${G.map(o => `<div class="ln"><button class="nm" ${op(o.g, [...o.R].sort(byPrazo))}>${esc(o.g)}</button><div class="c">${[...o.R].sort((a, b) => ord[kind(a)] - ord[kind(b)] || (a.concl || a.prazo).localeCompare(b.concl || b.prazo)).map(r => `<button class="pc ${kind(r)}" ${op(r.frente, [r])} aria-label="${esc(r.frente + ', ' + NOME[kind(r)])}" data-tip="${esc(r.frente + ': ' + curta(r).slice(0, 70))}\n${r.concl ? 'Concluída em ' + fmt(r.concl) : NOME[kind(r)] + ', prazo ' + fmt(r.prazo)}"><i></i></button>`).join('')}</div><b class="num">${o.c} de ${o.n}</b></div>`).join('')}</div>
    ${key([['var(--done)', 'Concluída'], ['var(--open)', 'Em aberto no prazo'], ['var(--rep)', 'Reprogramada: o prazo foi adiado'], ['var(--late)', 'Atrasada: o prazo venceu']])}</div>`);

  // 4. curva
  slide(gapA < 0 && gap >= 0 ? `A entrega está ${gap ? pl(gap, 'ação', 'ações') + ' à frente' : 'em dia'} pelo prazo atual, mas ${pl(-gapA, 'ação', 'ações')} atrás sem os adiamentos` : `${gap >= 0 ? 'A entrega acompanha o plano' : 'A entrega está abaixo do plano'}: ${S.c} concluídas para ${S.due} previstas até hoje`, 'Ações acumuladas por mês. O previsto segue o prazo atual de cada ação no Synergi.', `<div class="body two"><div class="fig" id="evo"><svg role="img" aria-label="Curva acumulada de ações previstas e concluídas"></svg></div>
    <div class="side num"><div><b style="color:var(--done)">${S.c}</b><span>concluídas</span></div><div><b>${S.due}</b><span>previstas até hoje, pelo prazo atual</span></div>${R.length ? `<div><b>${S.dueAnt}</b><span>previstas até hoje, sem os adiamentos: ${ritmo(gapA)}</span></div>` : ''}</div></div>`);

  // 5. situação por gerência/frente
  slide(conc || 'Todas as ações estão concluídas', `Quantidade de ações por ${um}, da mais avançada para a menos avançada. Clique nas barras para ver as ações${st.g ? '' : ' ou no nome para ver só a gerência'}.`,
    `<div class="body rows">${G.map(o => { const seg = [[o.c, '--done', '#fff', 'concluídas'], [o.ok, '--open', '#112a55', 'em aberto no prazo'], [o.rep, '--rep', '#112a55', 'reprogramadas'], [o.late, '--late', '#fff', 'atrasadas']].filter(x => x[0]);
      return `<div class="row">${st.g ? `<span class="nm">${esc(o.g)}</span>` : `<button class="nm" data-g="${esc(o.g)}" title="Ver só ${esc(o.g)}">${esc(o.g)}</button>`}<span class="trk num">${seg.map(([v, c, t, n]) => `<button ${op(`${o.g}: ${n}`, o.R.filter(r => COR[kind(r)] === c))} style="flex:${v} 0 1.6rem;--c:var(${c});--t:${t}" data-tip="${esc(o.g)}\n${v} ${n}">${v}</button>`).join('')}</span><span class="pc num">${pct(o.p)}</span><span class="ob">${o.o ? `${o.o} em aberto<br>${o.late ? `prazo mais antigo: ${fmt(o.next)}` : `próximo prazo: ${fmt(o.next)}`}` : 'Todas concluídas'}</span></div>`; }).join('')}
    <div style="margin-top:2rem">${key([['var(--done)', 'Concluída'], ['var(--open)', 'Em aberto no prazo'], ['var(--rep)', 'Reprogramada'], ['var(--late)', 'Atrasada']])}</div></div>`);

  // 6. ritmo mensal
  const cs = L.filter(r => r.concl).map(r => r.concl.slice(0, 7)).sort();
  const past = cs.length ? range(cs[0], hm > cs[cs.length - 1] ? hm : cs[cs.length - 1]) : [hm], lastO = open.length ? (open[open.length - 1].prazo || hm).slice(0, 7) : '';
  const fut = lastO ? range(hm, lastO > hm ? lastO : hm).slice(0, 10) : [];
  const nc = (X, m) => X.filter(r => r.concl.slice(0, 7) === m).length;
  const nf = (X, m) => X.filter(r => !r.concl && r.prazo && (m === hm ? r.prazo.slice(0, 7) <= m : r.prazo.slice(0, 7) === m)).length;
  const mx = Math.max(1, ...past.map(m => nc(L, m)), ...fut.map(m => nf(L, m))), mc = Math.max(1, ...G.flatMap(o => past.map(m => nc(o.R, m))));
  const best = past.map(m => [m, nc(L, m)]).sort((a, b) => b[1] - a[1])[0], pf = fut.map(m => [m, nf(L, m)]).sort((a, b) => b[1] - a[1])[0];
  const bar = v => v ? `${v}<u style="height:${(v / mx * 8).toFixed(2)}rem"></u>` : '';
  const t5 = !cm ? `Nenhuma conclusão em ${mes} até agora` : cm < cp ? `As conclusões caíram de ${cp} em ${mesP} para ${cm} em ${mes}` : `${mes[0].toUpperCase() + mes.slice(1)} tem ${pl(cm, 'conclusão', 'conclusões')}`;
  slide(t5 + (!pf ? '' : pf[0] === hm ? `, com ${pf[1]} a vencer no próprio mês` : `; ${MESL[+pf[0].slice(5) - 1]} concentra ${pf[1]} vencimentos`), `O pico de entrega foi ${mlabel(best[0])}, com ${pl(best[1], 'conclusão', 'conclusões')}.${fut.length ? ` ${mes[0].toUpperCase() + mes.slice(1)} a vencer inclui o que já está atrasado.` : ''} Clique em um número para ver as ações.`,
    `<div class="body wide"><table class="heat num"><thead><tr class="grp"><th class="g"></th><th colspan="${past.length}">Concluídas no mês</th>${fut.length ? `<th class="sp"></th><th colspan="${fut.length}">A vencer</th>` : ''}<th class="t"></th></tr></thead><tbody>
    <tr class="b"><td class="g">Total</td>${past.map(m => `<td>${bar(nc(L, m))}</td>`).join('')}${fut.length ? '<td class="sp"></td>' : ''}${fut.map(m => `<td class="f">${bar(nf(L, m))}</td>`).join('')}<td class="t">${S.c}/${S.n}</td></tr>
    <tr><th class="g"></th>${past.map(m => `<th>${mlabel(m)}</th>`).join('')}${fut.length ? '<th class="sp"></th>' : ''}${fut.map(m => `<th>${mlabel(m)}</th>`).join('')}<th class="t">Feito</th></tr>
    ${G.map(o => `<tr><td class="g">${esc(curtoG(o.g))}</td>${past.map(m => { const v = nc(o.R, m), a = v / mc; return `<td class="${v ? '' : 'z'}" ${v ? `style="background:color-mix(in srgb,var(--done) ${Math.round(18 + a * 82)}%,#fff);color:${a > .4 ? '#fff' : 'var(--ink)'}"` : ''} data-tip="${esc(o.g)}\n${mlabel(m)}: ${pl(v, 'concluída', 'concluídas')}">${v ? `<button ${op(`${o.g}: concluídas em ${mlabel(m)}`, o.R.filter(r => r.concl.slice(0, 7) === m))}>${v}</button>` : ''}</td>`; }).join('')}${fut.length ? '<td class="sp"></td>' : ''}${fut.map(m => { const v = nf(o.R, m); return `<td class="f ${v ? '' : 'z'}" data-tip="${esc(o.g)}\n${mlabel(m)}: ${v} a vencer">${v ? `<button ${op(`${o.g}: a vencer em ${mlabel(m)}`, o.R.filter(r => !r.concl && r.prazo && (m === hm ? r.prazo.slice(0, 7) <= m : r.prazo.slice(0, 7) === m)))}>${v}</button>` : ''}</td>`; }).join('')}<td class="t">${o.c}/${o.n}</td></tr>`).join('')}</tbody></table></div>`);

  // 7. atrasos e adiamentos
  const X = [...A, ...R.filter(r => !late(r)).sort((a, b) => days(b.ant, b.prazo) - days(a.ant, a.prazo))], MAXA = 7;
  slide(X.length ? [A.length && pl(A.length, 'ação está atrasada', 'ações estão atrasadas'), R.length && (A.length ? pl(R.length, 'teve o prazo adiado', 'tiveram o prazo adiado') : pl(R.length, 'ação teve o prazo adiado', 'ações tiveram o prazo adiado'))].filter(Boolean).join(' e ') : 'Nenhuma ação atrasada ou com prazo adiado', X.length ? 'Atrasadas primeiro; depois, as reprogramadas do maior para o menor adiamento. Clique no caso para abrir no Synergi.' : '',
    `<div class="body">${X.length ? `<div class="wide"><table class="tb"><thead><tr><th>Situação</th><th>Caso</th><th>Ação</th><th>Gerência</th><th>Resp.</th><th>Prazo anterior</th><th>Prazo atual</th><th>Diferença</th></tr></thead><tbody>${X.slice(0, MAXA).map(r => `<tr><td>${tag(r)}</td><td class="n">${caso(r)}</td><td>${acao(r)}</td><td>${esc(curtoG(r.gerencia))}</td><td class="n">${esc(r.resp || '')}</td><td class="n">${rep(r) ? fmt(r.ant) : 'o mesmo'}</td><td class="n">${fmt(r.prazo)}</td><td class="n"><b>${late(r) ? `${pl(days(r.prazo, hoje), 'dia', 'dias')} de atraso` : `+${pl(days(r.ant, r.prazo), 'dia', 'dias')}`}</b></td></tr>`).join('')}</tbody></table></div>${X.length > MAXA ? `<p class="sub">Mais ${X.length - MAXA} na lista completa.</p>` : ''}
    ${venc ? `<p class="call">Sem os adiamentos, ${pl(A.filter(r => !rep(r)).length + venc, 'ação estaria atrasada', 'ações estariam atrasadas')} hoje, em vez de ${A.length}.</p>` : ''}` : ''}</div>`);

  // 8. próximos vencimentos
  const N = S.soon, r30 = N.length - vm, W = [...new Set(N.map(r => r[dim]))].map(g => [g, N.filter(r => r[dim] === g).length]).sort((a, b) => b[1] - a[1]);
  slide(!N.length ? 'Nenhuma ação vence nos próximos 30 dias' : vm && r30 > 0 ? `${pl(vm, 'ação vence', 'ações vencem')} até ${dm(fimMes)} e mais ${r30} até ${dm(LIM)}` : `${pl(N.length, 'ação vence', 'ações vencem')} até ${dm(r30 > 0 ? LIM : fimMes)}`, N.length ? `${N.length > 11 ? 'As 11 primeiras por prazo; as demais estão na lista completa. ' : ''}Clique no caso para abrir no Synergi.` : '',
    `<div class="body two" ${N.length ? '' : 'hidden'}><div class="wide"><table class="tb one"><thead><tr><th>Prazo</th><th>Caso</th><th>Ação</th><th>Gerência</th><th>Resp.</th></tr></thead><tbody>${N.slice(0, 11).map(r => `<tr><td class="n"><b>${dm(r.prazo)}</b></td><td class="n">${caso(r)}</td><td>${acao(r)}</td><td class="n">${esc(curtoG(r.gerencia))}</td><td class="n">${esc(r.resp || '')}</td></tr>`).join('')}</tbody></table></div>
    <div><h3>Vencem em 30 dias, por ${um}</h3><div class="who num">${W.map(([g, v]) => `<button ${op(`${g}: vencem em 30 dias`, N.filter(r => r[dim] === g))}><span>${v}</span>${esc(curtoG(g))}<u style="width:${v / W[0][1] * 100}%"></u></button>`).join('')}</div></div></div>`);

  // 9. lista completa
  slide('Lista completa de ações', '', `<div class="flt"><select id="fs" aria-label="Situação">${[['open', 'Em aberto'], ['late', 'Atrasadas'], ['rep', 'Reprogramadas'], ['soon', 'Vencem em 30 dias'], ['done', 'Concluídas'], ['all', 'Todas']].map(([v, t]) => `<option value="${v}"${v === st.s ? ' selected' : ''}>${t}</option>`).join('')}</select><input type="search" id="fq" value="${esc(st.q)}" placeholder="Buscar ação, frente, responsável ou caso" aria-label="Buscar"></div><p class="sub" id="oLead" aria-live="polite"></p><div class="scroll" tabindex="0"><table class="tb" id="ac"></table></div>`, 'anx');

  $('#deck').innerHTML = out.join('');
  $('#fs').onchange = e => { st.s = e.target.value; acoes(L); };
  $('#fq').oninput = e => { st.q = e.target.value; acoes(L); };
  acoes(L); evo(L); go(st.i);
}

function acoes(L) {
  const q = st.q.toLowerCase(), f = { open: r => !r.concl, late, rep, soon: r => !r.concl && r.prazo >= hoje && r.prazo <= LIM, done: r => !!r.concl, all: () => true }[st.s];
  const X = L.filter(r => f(r) && (!q || (r.acao + ' ' + r.frente + ' ' + r.resp + ' ' + r.caso).toLowerCase().includes(q))).sort((a, b) => st.s === 'done' ? b.concl.localeCompare(a.concl) : byPrazo(a, b));
  $('#oLead').textContent = X.length ? `${pl(X.length, 'ação', 'ações')}, ${st.s === 'done' ? 'da conclusão mais recente para a mais antiga' : 'por ordem de prazo'}.` : 'Nenhuma ação encontrada. Mude a situação ou a busca.';
  $('#ac').innerHTML = X.length ? `<thead><tr><th>Prazo</th><th>Ação</th><th>Gerência</th><th>Resp.</th><th>Caso</th><th>Situação</th></tr></thead><tbody>${X.map(r => `<tr><td class="n">${fmt(r.prazo)}</td><td><b>${esc(r.frente)}:</b> ${esc(curta(r))}</td><td>${esc(curtoG(r.gerencia))}</td><td class="n">${esc(r.resp || '')}</td><td class="n">${caso(r)}</td><td>${tag(r)}${r.concl ? `<br>${fmt(r.concl)}` : rep(r) ? `<br>era ${fmt(r.ant)}` : ''}</td></tr>`).join('')}</tbody>` : '';
}

function evo(L) {
  const box = $('#evo'), svg = $('#evo svg'), mob = matchMedia('(max-width:760px)').matches;
  const W = mob ? box.clientWidth : 860, H = mob ? 300 : 440; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const ks = L.flatMap(r => [r.prazo, r.concl]).filter(Boolean).map(d => d.slice(0, 7)).sort(); if (!ks.length) return;
  const ms = range(ks[0], ks[ks.length - 1]), n = ms.length, cum = (k, m) => L.filter(r => r[k] && r[k].slice(0, 7) <= m).length;
  const ml = 38, mr = 14, mt = 34, mb = 32, iw = W - ml - mr, ih = H - mt - mb, hi = ms.indexOf(hm), dimM = new Date(+hm.slice(0, 4), +hm.slice(5), 0).getDate();
  const x = i => ml + (n === 1 ? iw / 2 : Math.max(0, i) * iw / (n - 1)), y = v => mt + ih - v / Math.max(L.length, 1) * ih;
  const tp = hi < 0 ? -1 : hi - 1 + +hoje.slice(8) / dimM, pT = L.filter(r => r.prazo && r.prazo <= hoje).length, rT = L.filter(r => r.concl && r.concl <= hoje).length;
  const P = [], C = []; ms.forEach((m, i) => { if (i === hi) P.push([tp, pT]); P.push([i, cum('prazo', m)]); if (m < hm) C.push([i, cum('concl', m)]); }); if (hi >= 0) C.push([tp, rT]);
  const path = a => a.map(([i, v], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(''), T = (X, Y, s, a, t) => `<text x="${X}" y="${Y}" text-anchor="${a}" ${s}>${t}</text>`;
  const step = L.length > 100 ? 40 : L.length > 40 ? 20 : L.length > 15 ? 10 : 5, mu = 'font-size="13" fill="var(--mut)"'; let g = '';
  for (let v = 0; v <= L.length; v += step) g += `<line x1="${ml}" x2="${W - mr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rule)"/>` + T(ml - 8, y(v) + 4, mu, 'end', v);
  const ev = Math.ceil(n / (mob ? 4 : 9)); ms.forEach((m, i) => { if (i % ev === 0) g += T(x(i), H - 8, mu, i ? 'middle' : 'start', mlabel(m)); });
  g += `<path d="${path(P)}" fill="none" stroke="#7b8993" stroke-width="2" stroke-dasharray="6 5"/><path d="${path(C)}" fill="none" stroke="var(--done)" stroke-width="3.5" stroke-linejoin="round"/>`;
  if (hi >= 0) g += `<line x1="${x(tp)}" x2="${x(tp)}" y1="${mt - 8}" y2="${mt + ih}" stroke="var(--ink)" stroke-dasharray="2 3"/>` + T(x(tp), mt - 14, 'font-size="13" fill="var(--ink)"', 'middle', 'hoje, ' + dm(hoje));
  const e = C[C.length - 1]; if (e) g += `<circle cx="${x(e[0])}" cy="${y(e[1])}" r="6" fill="var(--done)" stroke="#fff" stroke-width="2"/>` + T(x(e[0]) - 12, y(e[1]) - 14, 'font-size="16" font-weight="700" fill="var(--ink)"', 'end', e[1] + ' concluídas');
  if (!mob && hi >= 0 && hi < n - 2) g += T(W - mr, y(cum('prazo', ms[n - 1])) + 26, 'font-size="14" fill="var(--mut)"', 'end', 'previsto pelo prazo atual');
  const w = n > 1 ? iw / (n - 1) : iw; ms.forEach((m, i) => { g += `<rect x="${x(i) - w / 2}" y="${mt}" width="${w}" height="${ih}" fill="transparent" data-tip="${mlabel(m)}, acumulado no fim do mês\nPrevistas: ${cum('prazo', m)}${m < hm ? `\nConcluídas: ${cum('concl', m)}` : i === hi ? `\nAté hoje: ${rT} concluídas, ${pT} previstas` : ''}"/>`; });
  svg.innerHTML = g;
}

/* ---------- detalhe ---------- */
function detalhe([t, R]) {
  const um = R.length === 1, X = [...R].sort(byPrazo);
  $('#dt').textContent = um ? 'Detalhe da ação' : t; $('#dn').textContent = um ? '' : pl(R.length, 'ação', 'ações');
  $('#db').innerHTML = X.map(r => `<article style="--c:var(${COR[kind(r)]})"><h4>${esc(r.frente)}: ${esc(curta(r))}</h4><p>${tag(r)}${r.concl ? ` em ${fmt(r.concl)}` : late(r) ? ` há ${pl(days(r.prazo, hoje), 'dia', 'dias')}` : ''}</p><dl><div><dt>Prazo</dt><dd>${fmt(r.prazo)}</dd></div>${rep(r) ? `<div><dt>Prazo anterior</dt><dd>${fmt(r.ant)}</dd></div>` : ''}<div><dt>Gerência</dt><dd>${esc(curtoG(r.gerencia))}</dd></div><div><dt>Responsável</dt><dd>${esc(r.resp || 'não informado')}</dd></div><div><dt>Caso no Synergi</dt><dd>${caso(r)}</dd></div></dl></article>`).join('');
  $('#tip').style.display = 'none'; $('#dlg').showModal(); $('#db').scrollTop = 0;
}

/* ---------- navegação ---------- */
function fit() { if (matchMedia('(max-width:760px)').matches) { document.documentElement.style.fontSize = '10px'; return; }
  const bar = document.body.classList.contains('show') ? 0 : 56, m = bar ? 24 : 0; document.documentElement.style.fontSize = Math.min((innerWidth - m) / 128, (innerHeight - bar - m) / 72) + 'px'; }
function go(i) { const S = document.querySelectorAll('.s'); if (!S.length) return; st.i = Math.max(0, Math.min(S.length - 1, i));
  S.forEach((s, k) => { s.classList.toggle('on', k === st.i); }); $('#pg').textContent = `${st.i + 1} de ${S.length}`; $('#prev').disabled = !st.i; $('#next').disabled = st.i === S.length - 1;
  try { history.replaceState(null, '', '#' + (st.i + 1)); } catch {} $('#tip').style.display = 'none'; }
function show(on) { document.body.classList.toggle('show', on); fit(); }
function setG(g) { st.g = g; $('#fg').value = g; build(); }
$('#prev').onclick = () => go(st.i - 1); $('#next').onclick = () => go(st.i + 1);
$('#go').onclick = () => { show(true); document.documentElement.requestFullscreen?.().catch(() => {}); };
$('#pdf').onclick = () => print();
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) show(false); });
document.addEventListener('keydown', e => { if ($('#dlg').open) return; if (e.key === 'Escape') return show(false); if (e.target.closest('input,select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const b = e.target.closest('button'), scr = e.target.closest('.scroll');
  if (['ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && !b && !scr)) { e.preventDefault(); go(st.i + 1); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(st.i - 1); } else if (e.key === 'Home') go(0); else if (e.key === 'End') go(99); });
document.addEventListener('mousemove', e => { const t = $('#tip'), el = e.target.closest?.('[data-tip]'); if (!el) { t.style.display = 'none'; return; }
  t.textContent = el.dataset.tip; t.style.display = 'block'; t.style.left = Math.min(e.clientX + 14, innerWidth - t.offsetWidth - 8) + 'px'; t.style.top = Math.min(e.clientY + 14, innerHeight - t.offsetHeight - 8) + 'px'; });
document.addEventListener('click', e => { const o = e.target.closest('[data-o]'), b = e.target.closest('[data-g]'); if (e.target.id === 'dlg' || e.target.closest('#dx')) return $('#dlg').close(); if (e.target.closest('#dlg')) return; if (o) detalhe(OPEN[o.dataset.o]); else if (b) setG(b.dataset.g); else if (document.body.classList.contains('show') && !e.target.closest('input,select,a,button,.scroll,.map')) go(st.i + 1); });
$('#fg').onchange = e => setG(e.target.value);
addEventListener('hashchange', () => go((parseInt(location.hash.slice(1)) || 1) - 1));
let mobW = innerWidth; addEventListener('resize', () => { fit(); if (ROWS.length && innerWidth !== mobW) { mobW = innerWidth; evo(ROWS.filter(r => !st.g || r.gerencia === st.g)); } });

function load(txt, fonte) {
  const R = parseCSV(txt).filter(r => r.gerencia && r.acao);
  if (!R.length) { alert('Este arquivo não tem ações no formato do painel. Confira se as colunas gerencia, acao, prazo e concluido estão no cabeçalho.'); return; }
  ROWS = R; FONTE = fonte; const fg = $('#fg'); fg.length = 1;
  gerencias().forEach(g => fg.add(new Option(g, g))); if (!gerencias().includes(st.g)) st.g = ''; fg.value = st.g; build();
}
$('#up').onchange = e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => load(rd.result, f.name); rd.readAsText(f, 'utf-8'); e.target.value = ''; };
st.i = Math.max(0, (parseInt(location.hash.slice(1)) || 1) - 1); fit();
fetch('top_priority_2026.csv').then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => load(t, `Synergi, base de ${document.body.dataset.base}`))
  .catch(e => { if (e) console.error(e); $('#deck').innerHTML = '<p id="msg">Não foi possível abrir top_priority_2026.csv. Use “Carregar outro CSV” e selecione o arquivo.</p>'; });
}
