#!/usr/bin/env python3
"""Atualiza top_priority_2026.csv a partir do relatório "TOP PRIORITY" exportado do Synergi (.xlsx).

Uso: python3 -I atualizacao/atualizar_top_priority.py ARQUIVO.xlsx AAAA-MM-DD [--testar]
     AAAA-MM-DD = data em que o arquivo foi salvo (aparece no painel como data da base).
Saída: resumo do que mudou. Código 0 = atualizado, 3 = arquivo já processado, 2 = arquivo recusado (o painel não muda).
ultima_base.json guarda a impressão digital do arquivo publicado e dos recusados, para nenhum ser tratado duas vezes.

Regras
- Ação é a mesma quando caso + descrição coincidem. Se só a descrição mudou, casa por caso + responsável + prazo (par único).
- Prazo adiado: guarda em prazo_anterior o primeiro prazo conhecido, e o mantém nos adiamentos seguintes.
- Responsáveis entram só por iniciais, porque o repositório é público.
"""
import sys, re, csv, io, json, hashlib, pathlib, unicodedata
import openpyxl

RAIZ = pathlib.Path(__file__).resolve().parent.parent
CSVF, HTML, ESTADO = RAIZ / 'top_priority_2026.csv', RAIZ / 'index.html', RAIZ / 'atualizacao' / 'ultima_base.json'
EST = json.loads(ESTADO.read_text('utf-8')) if ESTADO.exists() else {'publicado': {}, 'recusados': []}
SHA, TESTAR = '', '--testar' in sys.argv
def gravar_estado(): ESTADO.write_text(json.dumps(EST, ensure_ascii=False, indent=1) + '\n', 'utf-8')
COLS = ['gerencia', 'top_priority', 'caso', 'frente', 'acao', 'responsavel', 'unidade', 'prazo', 'status', 'concluido', 'prazo_anterior']
CAB = {'acao': 'Descrição', 'unidade': 'Unidade responsável pela ação', 'resp': 'Usuário de Sinergia responsável pela ação', 'prazo': 'Prazo',
       'status': 'Status de ação devida', 'caso': 'Caso nr.', 'concluido': 'Concluído', 'titulo': 'Título'}

def recusar(m):
    if SHA and not TESTAR: EST['recusados'] = (EST['recusados'] + [SHA])[-50:]; gravar_estado()
    print('RECUSADO:', m); sys.exit(2)
def limpo(s): return re.sub(r'\s+', ' ', str(s or '')).strip()
def chave(s): return ''.join(c for c in unicodedata.normalize('NFD', limpo(s).upper()) if c.isalnum())
def data(v):
    if hasattr(v, 'strftime'): return v.strftime('%Y-%m-%d')
    v = limpo(v)
    m = re.match(r'(\d{4})-(\d\d)-(\d\d)', v)
    if m: return m[0]
    m = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', v)
    if m: return f'{m[3]}-{int(m[2]):02}-{int(m[1]):02}'
    if not v or 'no value' in v.lower(): return ''
    recusar(f'data não reconhecida: {v!r}')
def iniciais(n):
    p = [x for x in limpo(n).split() if x.lower() not in ('de', 'da', 'do', 'das', 'dos', 'e')]
    return ''.join(x[0].upper() + '.' for x in p) if p and 'not selected' not in n.lower() else ''
def unidade(u):
    u = limpo(u); return '' if 'not selected' in u.lower() else u.split(' - ')[-1]
def br(d): return '/'.join(reversed(d.split('-'))) if d else '(vazio)'

def main():
    global SHA
    a = [x for x in sys.argv[1:] if x != '--testar']; testar = TESTAR
    if len(a) != 2 or not re.fullmatch(r'\d{4}-\d\d-\d\d', a[1]): sys.exit(__doc__)
    SHA = hashlib.sha256(pathlib.Path(a[0]).read_bytes()).hexdigest()
    if not testar and SHA == EST['publicado'].get('sha256'): print('JÁ PUBLICADO'); sys.exit(3)
    if not testar and SHA in EST['recusados']: print('JÁ RECUSADO ANTES'); sys.exit(3)
    wb = openpyxl.load_workbook(a[0], data_only=True)
    if 'SearchResult' not in wb.sheetnames: recusar('a aba SearchResult não existe; não é a exportação do Synergi')
    L = list(wb['SearchResult'].iter_rows(values_only=True)); cab = [limpo(x) for x in L[0]]
    falta = [n for n in CAB.values() if n not in cab]
    if falta: recusar('colunas ausentes: ' + ', '.join(falta))
    ix = {k: cab.index(n) for k, n in CAB.items()}
    novas = [{k: r[i] for k, i in ix.items()} for r in L[1:] if limpo(r[ix['acao']])]
    velhas = list(csv.DictReader(io.StringIO(CSVF.read_text('utf-8-sig')), delimiter=';'))
    if len(novas) < .8 * len(velhas): recusar(f'só {len(novas)} ações, contra {len(velhas)} no painel; o arquivo parece parcial ou filtrado')
    if any('TOP PRIORITY' not in limpo(n['titulo']).upper() for n in novas): recusar('há casos que não são Top Priority')

    por, usados = {}, set()
    for i, v in enumerate(velhas): por.setdefault((v['caso'], chave(v['acao'])), []).append(i)
    ger = {v['caso']: v['gerencia'] for v in velhas}; ger.update({limpo(v['top_priority']): v['gerencia'] for v in velhas})
    frentes = {}
    for v in velhas: frentes.setdefault(v['caso'], {})[v['frente']] = chave(v['frente'])
    par = {}
    for j, n in enumerate(novas):
        c = [i for i in por.get((limpo(n['caso']), chave(n['acao'])), []) if i not in usados]
        if c: par[j] = c[0]; usados.add(c[0])
    reescritas = []
    for j, n in enumerate(novas):
        if j in par: continue
        k = (limpo(n['caso']), iniciais(n['resp']), data(n['prazo']))
        c = [i for i, v in enumerate(velhas) if i not in usados and (v['caso'], v['responsavel'], v['prazo']) == k]
        irmas = [m for m, x in enumerate(novas) if m not in par and (limpo(x['caso']), iniciais(x['resp']), data(x['prazo'])) == k]
        if len(c) == 1 and len(irmas) == 1: par[j] = c[0]; usados.add(c[0]); reescritas.append(limpo(n['acao']))

    saida, log = [], {k: [] for k in ('Concluídas', 'Reabertas', 'Prazo adiado', 'Prazo antecipado', 'Novas', 'Gerência nova (conferir nome)')}
    for j, n in enumerate(novas):
        v = velhas[par[j]] if j in par else None
        caso, tit, ac = limpo(n['caso']), limpo(n['titulo']), limpo(n['acao'])
        prazo, concl = data(n['prazo']), data(n['concluido'])
        if v:
            g, f, ant, ac = v['gerencia'], v['frente'], v.get('prazo_anterior', ''), v['acao'] if chave(v['acao']) == chave(ac) else ac
        else:
            g = ger.get(caso) or ger.get(tit)
            if not g: g = re.sub(r'^TOP PRIORITY\s*-?\s*', '', tit, flags=re.I).title(); log['Gerência nova (conferir nome)'].append(g)
            f = next((x for x, k in sorted(frentes.get(caso, {}).items(), key=lambda t: -len(t[1])) if k and chave(ac).startswith(k)), None) or limpo(re.split(r'\s-\s', ac)[0])[:40].capitalize()
            ant = ''
        r = dict(gerencia=g, top_priority=tit, caso=caso, frente=f, acao=ac, responsavel=iniciais(n['resp']), unidade=unidade(n['unidade']), prazo=prazo, status=limpo(n['status']), concluido=concl, prazo_anterior=ant)
        nome = f'{g}: {ac[:90]}'
        if not v: log['Novas'].append(f'{nome} (prazo {br(prazo)})')
        else:
            if concl and not v['concluido']: log['Concluídas'].append(f'{nome} (em {br(concl)}, prazo {br(prazo)})')
            if v['concluido'] and not concl: log['Reabertas'].append(nome)
            if prazo > v['prazo'] and v['prazo']:
                log['Prazo adiado'].append(f'{nome} ({br(v["prazo"])} para {br(prazo)})'); r['prazo_anterior'] = ant or v['prazo']
            elif prazo < v['prazo']: log['Prazo antecipado'].append(f'{nome} ({br(v["prazo"])} para {br(prazo)})')
            if r['prazo_anterior'] and r['prazo_anterior'] >= prazo: r['prazo_anterior'] = ''
        saida.append((par.get(j, len(velhas) + j), r))
    log['Saíram da base'] = [f"{v['gerencia']}: {v['acao'][:90]}" for i, v in enumerate(velhas) if i not in usados]
    log['Descrição reescrita'] = reescritas
    saida = [r for _, r in sorted(saida, key=lambda t: t[0])]
    b = io.StringIO(newline=''); w = csv.DictWriter(b, COLS, delimiter=';', lineterminator='\r\n'); w.writeheader(); w.writerows(saida)
    txt = b'\xef\xbb\xbf' + b.getvalue().encode()
    ref = a[1]; ab = [r for r in saida if not r['concluido']]; c = len(saida) - len(ab)
    print(f'Base de {br(ref)}: {len(saida)} ações, {c} concluídas ({c / len(saida) * 100:.1f}%), {len(ab)} em aberto, {sum(r["prazo"] < ref for r in ab)} atrasadas em {br(ref)}')
    for k, x in log.items():
        if x: print(f'{k}: {len(x)}'); [print('  -', y) for y in x]
    if txt == CSVF.read_bytes(): print('NADA MUDOU nas ações.')
    html = HTML.read_text('utf-8'); h2 = re.sub(r'data-base="[^"]*"', f'data-base="{br(ref)}"', html)
    if not testar:
        CSVF.write_bytes(txt); HTML.write_text(h2, 'utf-8')
        EST['publicado'] = {'arquivo': pathlib.Path(a[0]).name, 'data': ref, 'sha256': SHA}; gravar_estado()

main()
