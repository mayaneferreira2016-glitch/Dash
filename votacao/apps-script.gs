/**
 * Votação secreta — back-end no Google Sheets (Apps Script)
 *
 * Como instalar:
 * 1. Crie uma planilha nova no Google Sheets.
 * 2. Menu Extensões > Apps Script. Apague o que estiver lá e cole este arquivo inteiro.
 * 3. Troque a senha do organizador na linha ADMIN_KEY abaixo e salve.
 * 4. Implantar > Nova implantação > tipo "App da Web".
 *    - Executar como: Eu
 *    - Quem pode acessar: Qualquer pessoa
 * 5. Autorize e copie a URL que termina em /exec.
 * 6. Cole essa URL em SCRIPT_URL no arquivo votacao/index.html.
 *
 * O que fica salvo: só o código da votação e a opção escolhida, em linha
 * colocada em posição aleatória na aba "Votos". Nenhum nome, e-mail ou horário.
 */

const ADMIN_KEY = 'TROQUE-ESTA-SENHA';

function doGet() {
  return out_(state_());
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return out_({ error: 'Pedido inválido.' }); }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const c = cfg_();
    switch (body.action) {
      case 'vote': {
        if (!c || c.status !== 'open') return out_({ error: 'A votação não está aberta.' });
        if (body.pollId !== c.pollId) return out_({ error: 'Esta votação já mudou. Recarregue a página.' });
        if (!c.options.some(o => o.id === body.opt)) return out_({ error: 'Opção inválida.' });
        addVote_(c.pollId, body.opt);
        return out_(Object.assign({ ok: true }, state_()));
      }
      case 'check':
        return out_(isAdmin_(body) ? { ok: true } : { error: 'Senha incorreta.' });
      case 'create': {
        if (!isAdmin_(body)) return out_({ error: 'Senha incorreta.' });
        const q = String(body.question || '').trim().slice(0, 200);
        const opts = (body.options || []).map(s => String(s).trim().slice(0, 120)).filter(Boolean);
        if (!q || opts.length < 2) return out_({ error: 'Escreva a pergunta e pelo menos duas opções.' });
        setCfg_({ pollId: Utilities.getUuid(), question: q, options: opts.map((label, i) => ({ id: 'op' + i, label })), status: 'open' });
        return out_(Object.assign({ ok: true }, state_()));
      }
      case 'reveal': {
        if (!isAdmin_(body)) return out_({ error: 'Senha incorreta.' });
        if (!c) return out_({ error: 'Não há votação aberta.' });
        c.status = 'revealed';
        setCfg_(c);
        return out_(Object.assign({ ok: true }, state_()));
      }
      case 'reset': {
        if (!isAdmin_(body)) return out_({ error: 'Senha incorreta.' });
        setCfg_(null);
        return out_(Object.assign({ ok: true }, state_()));
      }
      default:
        return out_({ error: 'Ação desconhecida.' });
    }
  } finally {
    lock.releaseLock();
  }
}

// O resultado por opção só sai daqui depois que o organizador revela.
function state_() {
  const c = cfg_();
  if (!c) return { poll: null };
  const votes = votes_(c.pollId);
  const o = { poll: { pollId: c.pollId, question: c.question, options: c.options, status: c.status }, total: votes.length };
  if (c.status === 'revealed') {
    o.counts = {};
    votes.forEach(v => { o.counts[v] = (o.counts[v] || 0) + 1; });
  }
  return o;
}

function addVote_(pollId, opt) {
  const sh = sheet_();
  const n = sh.getLastRow();
  // Posição aleatória: a ordem das linhas não revela a ordem dos votos.
  const r = 1 + Math.floor(Math.random() * (n + 1));
  if (r > n) sh.appendRow([pollId, opt]);
  else { sh.insertRowBefore(r); sh.getRange(r, 1, 1, 2).setValues([[pollId, opt]]); }
}

function votes_(pollId) {
  const sh = sheet_();
  const n = sh.getLastRow();
  if (!n) return [];
  return sh.getRange(1, 1, n, 2).getValues().filter(r => r[0] === pollId).map(r => String(r[1]));
}

function isAdmin_(b) { return b && b.key === ADMIN_KEY && ADMIN_KEY !== 'TROQUE-ESTA-SENHA'; }
function sheet_() { const ss = SpreadsheetApp.getActive(); return ss.getSheetByName('Votos') || ss.insertSheet('Votos'); }
function cfg_() { const v = PropertiesService.getScriptProperties().getProperty('cfg'); return v ? JSON.parse(v) : null; }
function setCfg_(c) {
  const p = PropertiesService.getScriptProperties();
  if (c) p.setProperty('cfg', JSON.stringify(c)); else p.deleteProperty('cfg');
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
