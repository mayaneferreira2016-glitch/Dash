/* Painel Top Priority 2026 — lê top_priority_2026.csv (separador ; ou ,) e desenha o painel.
   Colunas esperadas: gerencia;top_priority;caso;frente;acao;responsavel;unidade;prazo;status;concluido
   Datas em AAAA-MM-DD (ou DD/MM/AAAA). Ação concluída = coluna "concluido" preenchida. */
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const pct = v => (v * 100).toFixed(1).replace('.', ',') + '%';
const nf = v => Number(v).toLocaleString('pt-BR');
const HOJE = new Date(); const hoje = iso(HOJE);
const st = { g: '', q: '', s: 'open' };
let ROWS = [];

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
      resp: g('responsavel'), prazo: normDate(g('prazo')), status: g('status'), concl: normDate(g('concluido')) };
  });
}
function situ(r) {
  if (r.concl) return r.concl <= r.prazo || !r.prazo ? 'done' : 'donelate';
  if (r.prazo && r.prazo < hoje) return 'late';
  return 'open';
}

/* ---------- cálculo ---------- */
function filtered() { return ROWS.filter(r => !st.g || r.gerencia === st.g); }
function gerencias() { return [...new Set(ROWS.map(r => r.gerencia))].sort((a, b) => a.localeCompare(b, 'pt-BR')); }
function stats(L) {
  const c = L.filter(r => r.concl), late = L.filter(r => situ(r) === 'late'), open = L.filter(r => !r.concl);
  const due = L.filter(r => r.prazo && r.prazo <= hoje).length;
  const ant = c.filter(r => r.prazo).map(r => days(r.concl, r.prazo));
  const lim = iso(new Date(HOJE.getTime() + 30 * 864e5));
  return { n: L.length, c: c.length, open: open.length, late: late.length, due, ontime: c.filter(r => !r.prazo || r.concl <= r.prazo).length,
    ant: ant.length ? ant.reduce((a, b) => a + b, 0) / ant.length : 0, soon: open.filter(r => r.prazo >= hoje && r.prazo <= lim).length,
    next: open.map(r => r.prazo).filter(Boolean).sort()[0] || '', last: open.map(r => r.prazo).filter(Boolean).sort().pop() || '' };
}
function months(L) {
  const ks = L.flatMap(r => [r.prazo, r.concl]).filter(Boolean).map(d => d.slice(0, 7)).sort();
  if (!ks.length) return [];
  const out = []; let [y, m] = ks[0].split('-').map(Number); const [ye, me] = ks[ks.length - 1].split('-').map(Number);
  while (y < ye || (y === ye && m <= me)) { out.push(y + '-' + String(m).padStart(2, '0')); m++; if (m > 12) { m = 1; y++; } }
  return out;
}

/* ---------- render ---------- */
function header() {
  const S = stats(ROWS), F = stats(filtered()), sel = st.g ? ` — ${st.g}` : '';
  const gap = S.c - S.due;
  $('#ttl').textContent = `Top Priority 2026: ${nf(S.c)} de ${nf(S.n)} ações concluídas (${pct(S.c / S.n)})${S.late ? `, ${S.late} atrasada${S.late > 1 ? 's' : ''}` : ', nenhuma atrasada'}`;
  $('#lead').textContent = `${gap >= 0 ? `A entrega está ${gap} ${gap === 1 ? 'ação' : 'ações'} à frente do previsto até hoje` : `A entrega está ${-gap} ${gap === -1 ? 'ação' : 'ações'} atrás do previsto até hoje`} (${S.c} concluídas contra ${S.due} com prazo vencido). As ações concluídas fecharam em média ${Math.round(S.ant)} dias antes do prazo. Restam ${S.open} ações, ${S.soon} delas com prazo nos próximos 30 dias.`;
  $('#facts').innerHTML = `
    <div class="fact"><b>${pct(F.n ? F.c / F.n : 0)}</b><span>concluídas${sel ? sel : ''} (${F.c} de ${F.n})</span></div>
    <div class="fact good"><b>${F.c ? pct(F.ontime / F.c) : '—'}</b><span>das concluídas dentro do prazo</span></div>
    <div class="fact"><b>${F.open}</b><span>em aberto</span></div>
    <div class="fact ${F.late ? 'bad' : 'good'}"><b>${F.late}</b><span>atrasadas</span></div>
    <div class="fact"><b>${F.c - F.due >= 0 ? '+' : ''}${F.c - F.due}</b><span>ações à frente do previsto</span></div>
    <div class="fact"><b>${F.soon}</b><span>vencem nos próximos 30 dias</span></div>`;
  $('#src').textContent = `${ROWS.length} ações · referência ${fmt(hoje)}`;
}

function evo() {
  const L = filtered(), ms = months(L), svg = $('#evo svg'), box = $('#evo');
  if (!ms.length) { svg.innerHTML = ''; return; }
  const plan = [], real = []; let p = 0, r = 0;
  for (const m of ms) { p += L.filter(x => x.prazo && x.prazo.slice(0, 7) === m).length; r += L.filter(x => x.concl && x.concl.slice(0, 7) === m).length; plan.push(p); real.push(r); }
  const hm = hoje.slice(0, 7), hi = ms.indexOf(hm), lastReal = hi >= 0 ? hi : (hm > ms[ms.length - 1] ? ms.length - 1 : -1);
  const inM = L.filter(x => x.concl && x.concl.slice(0, 7) === hm).length;
  const prevK = (() => { const [y, m] = hm.split('-').map(Number); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); })();
  const inPrev = L.filter(x => x.concl && x.concl.slice(0, 7) === prevK).length;
  $('#evoLead').textContent = `Concluídas acumuladas: ${real[lastReal] ?? 0} de ${L.length}. Em ${MES[+prevK.slice(5) - 1]} foram ${inPrev} entregas${inM ? ` e em ${MES[+hm.slice(5) - 1]} já são ${inM}` : ''}. A curva prevista termina em ${mlabel(ms[ms.length - 1])}, quando vence a última ação.`;
  // ponto de hoje: previsto = prazos até hoje; realizado = concluídas até hoje (não o mês inteiro)
  const hasToday = hi >= 0, dim = new Date(+hm.slice(0, 4), +hm.slice(5), 0).getDate();
  const tPos = hasToday ? (hi - 1) + (+hoje.slice(8) / dim) : -1;
  const planToday = L.filter(x => x.prazo && x.prazo <= hoje).length, realToday = L.filter(x => x.concl && x.concl <= hoje).length;
  const draw = () => {
    const W = box.clientWidth, H = box.clientHeight, ml = 40, mr = 16, mt = 26, mb = 34, iw = W - ml - mr, ih = H - mt - mb, n = ms.length;
    const max = Math.max(L.length, 1), x = i => ml + (n === 1 ? iw / 2 : Math.max(0, i) * iw / (n - 1)), y = v => mt + ih - v / max * ih;
    const step = Math.max(1, Math.ceil(max / 5 / 10) * 10 || 1);
    let g = '';
    for (let v = 0; v <= max; v += step) g += `<line x1="${ml}" x2="${W - mr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rule)"/><text x="${ml - 8}" y="${y(v) + 4}" font-size="12" text-anchor="end" fill="var(--mut)">${v}</text>`;
    const every = W < 520 ? Math.ceil(n / 5) : Math.ceil(n / 12);
    ms.forEach((m, i) => { if (i % every === 0 || i === n - 1) g += `<text x="${x(i)}" y="${H - 10}" font-size="12" text-anchor="middle" fill="var(--mut)">${mlabel(m)}</text>`; });
    const pts = a => a.map(([i, v], k) => `${k ? 'L' : 'M'}${x(i)},${y(v)}`).join('');
    // previsto: fim de cada mês, com o ponto de hoje inserido no mês corrente
    const pPlan = [];
    plan.forEach((v, i) => { if (hasToday && i === hi) pPlan.push([tPos, planToday]); pPlan.push([i, v]); });
    g += `<path d="${pts(pPlan)}" fill="none" stroke="var(--plan)" stroke-width="2" stroke-dasharray="6 5"/>`;
    // realizado: fim de cada mês fechado + hoje
    const lastClosed = hasToday ? hi - 1 : lastReal;
    const pReal = real.slice(0, lastClosed + 1).map((v, i) => [i, v]);
    if (hasToday) pReal.push([tPos, realToday]);
    const endR = pReal[pReal.length - 1];
    if (pReal.length) g += `<path d="${pts(pReal)}" fill="none" stroke="var(--ink)" stroke-width="3"/>`;
    if (hasToday) {
      g += `<line x1="${x(tPos)}" x2="${x(tPos)}" y1="${mt}" y2="${mt + ih}" stroke="var(--ink)" stroke-dasharray="2 3"/><text x="${x(tPos) + 6}" y="${mt + 12}" font-size="12" fill="var(--ink)">hoje ${fmt(hoje).slice(0, 5)}</text>`;
      g += `<circle cx="${x(tPos)}" cy="${y(planToday)}" r="4" fill="var(--panel)" stroke="var(--plan)" stroke-width="2"/><text x="${x(tPos) + 8}" y="${y(planToday) + 16}" font-size="12" fill="var(--mut)">${planToday} previstas até hoje</text>`;
    }
    if (endR) g += `<circle cx="${x(endR[0])}" cy="${y(endR[1])}" r="5" fill="var(--ink)" stroke="var(--panel)" stroke-width="2"/><text x="${x(endR[0]) - 8}" y="${y(endR[1]) - 10}" font-size="13" font-weight="700" text-anchor="end" fill="var(--ink)">${endR[1]} concluídas</text>`;
    g += `<text x="${x(n - 1)}" y="${y(plan[n - 1]) + 18}" font-size="12" text-anchor="end" fill="var(--mut)">${plan[n - 1]} previstas no total</text>`;
    ms.forEach((m, i) => { const w = n > 1 ? iw / (n - 1) : iw; const closed = i <= lastClosed; g += `<rect x="${x(i) - w / 2}" y="${mt}" width="${w}" height="${ih}" fill="transparent" data-tip="${esc(mlabel(m))} (fim do mês)\nPrevistas acumuladas: ${plan[i]}${closed ? `\nConcluídas acumuladas: ${real[i]}\nConcluídas no mês: ${real[i] - (i ? real[i - 1] : 0)}` : (hasToday && i === hi ? `\nAté hoje: ${realToday} concluídas x ${planToday} previstas` : '')}"/>`; });
    svg.innerHTML = g;
  };
  if (!box._ro) { box._ro = new ResizeObserver(() => box._draw && box._draw()); box._ro.observe(box); }
  box._draw = draw; draw();
}

function grows() {
  const G = gerencias().map(g => ({ g, ...stats(ROWS.filter(r => r.gerencia === g)) })).sort((a, b) => a.c / a.n - b.c / b.n);
  const low = G[0], top = G[G.length - 1];
  $('#gLead').textContent = `${top.g} lidera com ${pct(top.c / top.n)} concluídas; ${low.g} tem a maior parte do caminho pela frente (${pct(low.c / low.n)}, ${low.open} ações em aberto até ${fmt(low.last)}).`;
  $('#grows').innerHTML = G.map(o => `<button class="grow" data-g="${esc(o.g)}" aria-pressed="${st.g === o.g}">
     <div><div class="nm">${esc(o.g)}</div><div class="sub">${o.c} de ${o.n} concluídas</div></div>
     <div class="track" aria-hidden="true"><i class="c" style="width:${o.c / o.n * 100}%"></i><i class="o" style="width:${(o.open - o.late) / o.n * 100}%"></i><i class="l" style="width:${o.late / o.n * 100}%"></i></div>
     <div class="pc">${pct(o.c / o.n)}</div>
     <div class="nx">${o.open ? `${o.open} em aberto${o.late ? ` · <b style="color:var(--brick)">${o.late} atrasada${o.late > 1 ? 's' : ''}</b>` : ''}<br>próxima: ${fmt(o.next)} · última: ${fmt(o.last)}` : '<span class="tag t-ok">Concluída</span>'}</div>
   </button>`).join('');
}

function heat() {
  const ms = months(ROWS), hm = hoje.slice(0, 7), G = gerencias();
  const past = ms.filter(m => m <= hm), fut = ms.filter(m => m > hm);
  const showFut = fut.slice(0, 8);
  let h = `<thead><tr><th class="g">Gerência</th>${past.map(m => `<th>${mlabel(m)}</th>`).join('')}${showFut.map(m => `<th style="color:var(--mut)">${mlabel(m)}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>`;
  const row = (name, L, bold) => {
    let t = `<tr${st.g && name === st.g ? ' style="outline:2px solid var(--ink)"' : ''}><td class="g">${bold ? '<b>' + esc(name) + '</b>' : esc(name)}</td>`;
    for (const m of past) { const v = L.filter(r => r.concl && r.concl.slice(0, 7) === m).length; const a = Math.min(1, v / 8); t += `<td class="${v ? '' : 'z'}" style="${v ? `background:color-mix(in srgb,var(--ink) ${Math.round(a * 70 + 8)}%,transparent);color:${a > .45 ? 'var(--bg)' : 'var(--ink)'}` : ''}" title="${esc(name)} · ${mlabel(m)}: ${v} concluídas">${v || '·'}</td>`; }
    for (const m of showFut) { const v = L.filter(r => !r.concl && r.prazo && r.prazo.slice(0, 7) === m).length; t += `<td class="fut" style="color:var(--mut)" title="${esc(name)} · ${mlabel(m)}: ${v} previstas">${v || ''}</td>`; }
    return t + `<td class="num"><b>${L.filter(r => r.concl).length}</b>/${L.length}</td></tr>`;
  };
  h += G.map(g => row(g, ROWS.filter(r => r.gerencia === g))).join('') + row('Total', ROWS, true) + '</tbody>';
  $('#heat').innerHTML = h;
  const byM = past.map(m => [m, ROWS.filter(r => r.concl && r.concl.slice(0, 7) === m).length]).sort((a, b) => b[1] - a[1])[0];
  $('#hLead').textContent = byM ? `O mês de maior entrega foi ${mlabel(byM[0])}, com ${byM[1]} ações concluídas. Os meses hachurados mostram o que ainda vence: ${ROWS.filter(r => !r.concl).length} ações até ${mlabel(fut[fut.length - 1] || hm)}.` : '';
}

function frentes() {
  if (!$('#fr')) return;
  const L = filtered(), q = st.q.toLowerCase();
  const map = new Map();
  for (const r of L) { const k = r.gerencia + '|' + r.frente; if (!map.has(k)) map.set(k, []); map.get(k).push(r); }
  const F = [...map.entries()].map(([k, rs]) => ({ g: k.split('|')[0], f: k.split('|')[1], ...stats(rs) }))
    .filter(o => !q || (o.f + ' ' + o.g).toLowerCase().includes(q)).sort((a, b) => a.c / a.n - b.c / b.n || b.n - a.n);
  const done = F.filter(o => o.c === o.n).length;
  $('#fLead').textContent = `${F.length} frentes${st.g ? ' nesta gerência' : ''}; ${done} já concluídas por completo.`;
  $('#fr').innerHTML = `<thead><tr><th>Frente</th>${st.g ? '' : '<th>Gerência</th>'}<th class="num">Ações</th><th class="num">Concluídas</th><th>Progresso</th><th class="num">Próximo prazo</th></tr></thead><tbody>` +
    F.map(o => `<tr><td><b>${esc(o.f)}</b></td>${st.g ? '' : `<td>${esc(o.g)}</td>`}<td class="num">${o.n}</td><td class="num">${o.c}</td><td><div class="mini" title="${pct(o.c / o.n)}"><i style="width:${o.c / o.n * 100}%"></i></div><span class="nx">${pct(o.c / o.n)}</span></td><td class="num">${o.open ? fmt(o.next) : '<span class="tag t-ok">Concluída</span>'}</td></tr>`).join('') + '</tbody>';
}

function acoes() {
  const q = st.q.toLowerCase(), lim = iso(new Date(HOJE.getTime() + 30 * 864e5));
  let L = filtered().filter(r => !q || (r.acao + ' ' + r.frente + ' ' + r.resp + ' ' + r.caso).toLowerCase().includes(q));
  const f = { open: r => !r.concl, late: r => situ(r) === 'late', soon: r => !r.concl && r.prazo >= hoje && r.prazo <= lim, done: r => !!r.concl, all: () => true }[st.s];
  L = L.filter(f).sort((a, b) => st.s === 'done' ? (b.concl || '').localeCompare(a.concl || '') : (a.prazo || '9').localeCompare(b.prazo || '9'));
  const T = { open: 'Ações em aberto', late: 'Ações atrasadas', soon: 'Vencem nos próximos 30 dias', done: 'Ações concluídas', all: 'Todas as ações' }[st.s];
  $('#oTitle').textContent = T;
  $('#oLead').textContent = `${L.length} ${L.length === 1 ? 'ação' : 'ações'}${st.g ? ' de ' + st.g : ''}, ordenadas pelo ${st.s === 'done' ? 'fechamento mais recente' : 'prazo mais próximo'}.`;
  const tag = r => { const s = situ(r);
    if (s === 'late') return `<span class="tag t-late">Atrasada ${days(r.prazo, hoje)} d</span>`;
    if (s === 'done') return `<span class="tag t-ok">Concluída ${fmt(r.concl).slice(0, 5)}</span>`;
    if (s === 'donelate') return `<span class="tag t-late">Concluída após prazo</span>`;
    const d = days(hoje, r.prazo); return `<span class="tag ${d <= 30 ? 't-soon' : 't-open'}">em ${d} d</span>`; };
  $('#ac').innerHTML = L.length ? `<thead><tr><th>Prazo</th><th>Ação</th>${st.g ? '' : '<th>Gerência</th>'}<th>Responsável</th><th>Situação</th></tr></thead><tbody>` +
    L.map(r => `<tr><td class="num">${fmt(r.prazo)}</td><td><b>${esc(r.frente)}</b> — ${esc(curta(r))}<div class="nx">Caso ${esc(r.caso)}</div></td>${st.g ? '' : `<td>${esc(r.gerencia)}</td>`}<td>${esc(r.resp || '—')}</td><td>${tag(r)}</td></tr>`).join('') + '</tbody>'
    : '<tbody><tr><td class="empty">Nenhuma ação nesta seleção.</td></tr></tbody>';
}

function curta(r) {
  let t = r.acao.replace(new RegExp('^' + r.frente.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*-?\\s*', 'i'), '');
  t = t.replace(/^(-\s*)?SEGURAN[ÇC]A DO TRABALHO\s*-\s*/i, '');
  return t || r.acao;
}
function all() { header(); evo(); grows(); heat(); frentes(); acoes(); }

function load(txt, nome) {
  ROWS = parseCSV(txt).filter(r => r.gerencia);
  const fg = $('#fg'); fg.length = 1;
  gerencias().forEach(g => { const o = document.createElement('option'); o.value = g; o.textContent = g; fg.appendChild(o); });
  if (st.g && !gerencias().includes(st.g)) st.g = '';
  fg.value = st.g;
  $('#foot').textContent = `Fonte: ${nome} (relatório Synergi "TOP PRIORITY", unidade Albras). Ação concluída = data de conclusão preenchida; atrasada = em aberto com prazo anterior a ${fmt(hoje)}. Gerência = título do Top Priority.`;
  all();
}

/* ---------- eventos ---------- */
const tip = $('#tip');
document.addEventListener('mousemove', e => { const el = e.target.closest?.('[data-tip]'); if (!el) { tip.style.display = 'none'; return; }
  tip.textContent = el.dataset.tip; tip.style.display = 'block';
  tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = Math.min(e.clientY + 14, innerHeight - tip.offsetHeight - 8) + 'px'; });
document.addEventListener('click', e => { const b = e.target.closest('.grow'); if (b) { st.g = st.g === b.dataset.g ? '' : b.dataset.g; $('#fg').value = st.g; all(); } });
$('#fg').onchange = e => { st.g = e.target.value; all(); };
$('#fq').oninput = e => { st.q = e.target.value; frentes(); acoes(); };
$('#fs').onchange = e => { st.s = e.target.value; acoes(); };
$('#up').onchange = e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => load(rd.result, f.name); rd.readAsText(f, 'utf-8'); e.target.value = ''; };

fetch('top_priority_2026.csv').then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => load(t, 'top_priority_2026.csv'))
  .catch(() => { $('#lead').textContent = 'Não consegui abrir top_priority_2026.csv automaticamente (o navegador bloqueia ao abrir o HTML direto do computador). Clique em "Carregar outro CSV" e selecione o arquivo.'; });
}
