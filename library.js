/* 判決の検索と通読。app.js から渡された部品だけを使い、ゲームの記録には触らない */
window.LIBRARY = ({ EN, L, A, helps, notes, after, BASIS, orig, esc, txt, day, inst, show, langLink, cases, carry, spot }) => {
  const DATA = Object.fromEntries(Object.entries(window.LIBRARY_DATA).map(([k, v]) => [k.slice(1), v])), TEXT = window.LIBRARY_TEXT, all = cases.filter(c => DATA[c.id] && TEXT[c.id]), by = new Map(all.map(c => [c.id, c]));
  const PAGE = 20, NEW = { q: '', topic: '', kind: '', sk: '', n: PAGE };
  /* 条件と位置。この画面を開いている間だけ覚える。row は選んだ行、origin は関連記事をたどる前の記事 */
  let S = { ...NEW, row: '', origin: '', seen: false, moved: false, top: '' };
  if (carry && typeof carry === 'object') for (const k of ['q', 'topic', 'kind', 'sk', 'row', 'origin', 'top']) if (typeof carry[k] === 'string') S[k] = carry[k].slice(0, 200);
  if (carry) { S.n = Math.max(PAGE, Math.min(all.length, +carry.n || PAGE)); S.seen = !!carry.seen; S.moved = true; }

  /* ---------- 検索 ---------- */
  const norm = t => t.normalize('NFKC').toLowerCase().replace(/’/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
  const ids = new Map(all.map(c => [c.id.toLowerCase(), c.id]));
  const KINDS = [['prison', L('実刑', 'Prison term to serve')], ['suspended', L('執行猶予', 'Suspended sentence')], ['acquittal', L('無罪', 'Acquittal')]];
  const uniq = f => [...new Map(all.map(f))], TOPICS = uniq(c => [c.ck, c.category]).sort((a, b) => a[0] - b[0]).map(([k, t]) => [String(k), t]);
  const STAGES = ['first', 'second', 'remand', 'supreme'].map(k => [k, (all.find(c => c.sk === k) || {}).stage]).filter(([, t]) => t);
  /* 番号だけの時は、作品内の番号と完全に同じものを出す。「10年」のような言葉は、本文から探す */
  const match = q => {
    const t = norm(q); if (!t) return () => true;
    const m = t.match(/^(no\.? ?|# ?)?(t?)(\d{1,3})$/);
    if (m) { const id = ids.get(m[2] + m[3]) || ids.get(m[2] + m[3].padStart(2, '0')); if (id) return c => c.id === id; if (m[1] || m[2]) return () => false; }
    const words = t.split(' '); return c => words.every(w => DATA[c.id].find.includes(w));
  };
  const hits = () => { const f = match(S.q); return all.filter(c => (!S.topic || String(c.ck) === S.topic) && (!S.kind || c.answer.kind === S.kind) && (!S.sk || c.sk === S.sk) && f(c)); };

  /* ---------- 一覧 ---------- */
  const tag = c => [c.category, TEXT[c.id].n].filter(Boolean).map(esc).join(L('　', ' · '));
  const row = c => `<li><a class="row" href="#read-${c.id}" data-id="${c.id}"><span class="body"><b>${esc(c.title)}</b><span class="sub">${tag(c)}</span></span>${A.next}</a></li>`;
  const result = () => { const h = hits(), n = Math.min(S.n, h.length);
    return h.length ? `<ul class="rows gap8" id="hits">${h.slice(0, n).map(row).join('')}</ul>${n < h.length ? `<button type="button" class="wide gap24" id="lib-more">${L('もっと見る', 'Show more')}</button>` : ''}`
      : `<div class="none"><h2>${L('該当する事件がありません', 'No cases found')}</h2><p class="gap8">${L('言葉を短くするか、条件を外してください。', 'Try fewer words or remove a filter.')}</p><button type="button" class="gap16" id="lib-none">${L('条件をクリア', 'Clear filters')}</button></div>`; };
  const count = () => { const n = hits().length; return L(`${all.length}件のうち${n}件`, n === 1 ? `1 of ${all.length} cases` : `${n} of ${all.length} cases`); };
  const pick = (id, label, list) => `<label class="sel">${label}<select id="${id}"><option value="">${L('すべて', 'All')}</option>${list.map(([k, t]) => `<option value="${esc(k)}"${k === S[id.slice(4)] ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const list = back => {
    S.seen = true; S.origin = '';
    if (![['topic', TOPICS], ['kind', KINDS], ['sk', STAGES]].every(([k, l]) => !S[k] || l.some(([v]) => v === S[k]))) S = { ...S, ...NEW };
    /* 選んだ行が、まだ出していない所にある時は、そこまで出す */
    const need = back && S.row ? hits().findIndex(c => c.id === S.row) + 1 : 0; if (need > S.n) S.n = need;
    show(`<div class="library grow"><nav class="top" aria-label="${L('移動', 'Navigation')}"><a href="#home">${L('ゲームのホームへ', 'Back to the game')}</a>${langLink()}</nav>
      <h1>${L('判決を検索して読む', 'Browse court rulings')}</h1>
      <p class="gap8">${L('自分の判決を選ばずに、事件の経緯と裁判所の判断を読めます。', 'Read what happened and why the court ruled as it did, without choosing a sentence.')}</p>
      <p class="sub gap8">${L('子どもへの被害、死亡、虐待、性暴力などを含みます。読みたい事件を選んでください。', 'Some cases involve harm to children, death, abuse or sexual violence. Choose which cases to read.')}</p>
      <form class="find gap24" role="search" id="find"><label class="sel" for="lib-q">${L('検索', 'Search')}</label><input id="lib-q" type="search" value="${esc(S.q)}" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-describedby="lib-help"><p class="sub gap8" id="lib-help">${L('言葉か、作品内の番号（No.06 など）で探せます。', 'Search by word, or by this site’s own case number (such as No. 06).')}</p>
        <div class="picks gap8">${pick('lib-topic', L('分野', 'Topic'), TOPICS)}${pick('lib-kind', L('判決の種類', 'Outcome'), KINDS)}${pick('lib-sk', L('審級', 'Court stage'), STAGES)}</div>
        <button type="button" class="text gap8" id="lib-clear">${L('条件をクリア', 'Clear filters')}</button></form>
      <section class="gap24" aria-labelledby="lib-count"><h2 id="lib-count" aria-live="polite">${count()}</h2><p class="sub">${L('判決の種類は取り上げた審級の結果です。日本の裁判全体の傾向を表すものではありません。', 'Outcomes are for the court stage covered here. These cases do not represent Japanese trials as a whole.')}</p><div id="lib-out">${result()}</div></section></div>`, L('判決を検索して読む', 'Browse court rulings'));
    const $ = id => document.getElementById(id), q = $('lib-q'), out = $('lib-out'), sel = { topic: $('lib-topic'), kind: $('lib-kind'), sk: $('lib-sk') };
    let typing = false, timer;
    /* 入力欄は作り直さない。変換中の文字とカーソルを守るため、件数と結果だけを書き換える */
    const paint = () => { S.n = PAGE; S.row = ''; $('lib-count').textContent = count(); out.innerHTML = result(); };
    const take = () => { clearTimeout(timer); timer = setTimeout(() => { if (typing || !q.isConnected || q.value === S.q) return; S.q = q.value; paint(); }, 120); };
    q.addEventListener('compositionstart', () => { typing = true; }); q.addEventListener('compositionend', () => { typing = false; take(); });
    q.addEventListener('input', e => { if (!e.isComposing && !typing) take(); });
    $('find').addEventListener('submit', e => { e.preventDefault(); if (typing) return; clearTimeout(timer); S.q = q.value; paint(); });
    for (const [k, e] of Object.entries(sel)) e.addEventListener('change', () => { S.q = q.value; S[k] = e.value; paint(); });
    const clear = () => { clearTimeout(timer); Object.assign(S, NEW); q.value = ''; for (const e of Object.values(sel)) e.value = ''; paint(); q.focus({ preventScroll: true }); $('find').scrollIntoView({ block: 'nearest' }); };
    $('lib-clear').addEventListener('click', clear);
    out.addEventListener('click', e => {
      const a = e.target.closest('a[data-id]'); if (a) { S.row = a.dataset.id; return; }
      if (e.target.closest('#lib-none')) return clear();
      if (e.target.closest('#lib-more')) { const n = out.querySelectorAll('.row').length, y = scrollY; S.n = n + PAGE; out.innerHTML = result(); window.scrollTo(0, y); out.querySelectorAll('.row')[n].focus({ preventScroll: true }); }
    });
    /* 記事から戻った時は、選んだ行へ戻す。言語を切り替えたあとは行の高さが違うので、行を目印にする */
    const find = id => id && out.querySelector(`a[data-id="${CSS.escape(id)}"]`), was = find(S.row);
    if (S.moved && S.top && find(S.top)) find(S.top).scrollIntoView({ block: 'start' });
    else if (back && was && (S.moved || !spot.library)) was.scrollIntoView({ block: 'center' });
    if (back && was) was.focus({ preventScroll: true });
    S.moved = false; S.top = '';
  };

  /* ---------- 通読 ---------- */
  const OK = /^https:\/\/(www\.courts\.go\.jp|www\.ntsel\.go\.jp)\/[^\s"'<>]+\.pdf$/;
  const page = ([a, b]) => L(a === b ? `${a}頁` : `${a}〜${b}頁`, a === b ? `p. ${a}` : `pp. ${a}–${b}`);
  const paper = s => `<li>${s.n.map(([ja, en, ps]) => `<p><span class="nm">${esc(L(ja, en))}</span> ${ps.map(p => `<a class="doc" href="${esc(s.u)}#page=${p[0]}" target="_blank" rel="noopener noreferrer">${page(p)}</a>`).join(' ')}</p>`).join('')}</li>`;
  const sources = c => { const src = DATA[c.id].src.filter(s => OK.test(s.u)), court = src.filter(s => s.r), etc = src.filter(s => !s.r), r = c.record;
    return `<section class="src"><h2>${L('出典', 'Sources')}</h2>${r ? `<p class="gap8">${esc(r.court)}${inst(c)}${day(r.date) ? L('　', ', ') + day(r.date) : ''}<br>${L('裁判所の事件番号：', 'Court case number: ')}<span lang="ja">${esc(r.number)}</span></p>` : ''}
      ${orig(c, src.length ? `${court.length ? `<h3 class="gap16">${L('裁判所の判決・決定（PDF）', 'Court rulings (PDF, in Japanese)')}</h3><ul>${court.map(paper).join('')}</ul>` : ''}${etc.length ? `<h3 class="gap16">${L('判決とは別の資料（PDF）', 'Other material, not a ruling (PDF, in Japanese)')}</h3><ul>${etc.map(paper).join('')}</ul>` : ''}<p class="sub gap8">${L('リンクは新しいタブで開きます。', 'Links open in a new tab.')}</p>` : '')}
      <p class="sub gap8">${BASIS}</p></section>`; };
  /* 前後の事件の、内容の注意。ボタンの大きさを変えないように、件数の行に続けて書き、読み上げではボタンの説明にする */
  const ahead = (c, k, t) => c && TEXT[c.id].n ? `<br><span id="to-${k}">${t}${L('（', ' (')}${esc(TEXT[c.id].n)}${L('）', ')')}</span>` : '';
  const said = (c, k) => c && TEXT[c.id].n ? ` aria-describedby="to-${k}"` : '';
  const read = id => {
    const c = by.get(id);
    const t = TEXT[id], order = S.seen ? hits() : all, i = order.findIndex(x => x.id === id), prev = order[i - 1], next = i < 0 ? null : order[i + 1];
    if (S.origin === id || !by.has(S.origin)) S.origin = '';
    const rel = DATA[id].rel.filter(k => by.has(k) && k !== id);
    show(`<article class="library read-page grow"><nav class="top" aria-label="${L('移動', 'Navigation')}"><a href="#library">${L('検索結果に戻る', 'Back to results')}</a>${langLink()}</nav>
      ${S.origin ? `<p><a class="doc" id="origin" href="#read-${S.origin}">${L('元の記事に戻る', 'Back to the previous article')}</a></p>` : ''}
      <p class="sub">${L('分野：', 'Topic: ')}${esc(c.category)}${t.n ? `<br>${L('内容の注意：', 'Content note: ')}${esc(t.n)}` : ''}</p>
      <h1 class="gap8">${esc(t.t)}</h1>
      ${t.p.map((x, k) => `<p class="${k ? 'gap16' : 'read gap16'}">${txt(x)}</p>`).join('')}
      <section><h2>${L('取り上げた裁判の結論', 'The ruling covered here')}</h2><p class="sub gap8">${L('審級：', 'Court stage: ')}${esc(c.stage)}${c.charge ? `<br>${L('起訴された罪：', 'Charge: ')}${esc(c.charge)}` : ''}<br>${L('裁判所が認めた罪：', 'Found by the court: ')}${esc(c.found)}</p><p class="ruling gap8">${t.v.map(([a, b]) => `<span>${txt(a + L('　', ': ') + b)}</span>`).join(' ')}</p>${t.s ? `<p class="sub gap8">${esc(t.s)}</p>` : ''}${after(c) ? `<p class="sub gap8">${L('そのあと：', 'Afterward: ')}${esc(after(c))}</p>` : ''}</section>
      <section><h2>${L('裁判所の理由', 'The court’s reasons')}</h2><p class="gap8">${txt(t.w)}</p></section>
      <section><h2>${L('編集部からの問い', 'Questions from the editors')}</h2><ul class="ask-list">${t.q.map(x => `<li>${txt(x)}</li>`).join('')}</ul>${notes(c)}</section>
      ${sources(c)}
      ${helps(c)}<p class="sub gap24">${L('当事者やご家族への中傷、特定、連絡はしないでください。', 'Please do not abuse, try to identify or contact the people involved or their families.')}<br><a class="doc" href="#about">${L('このサイトの注意とお願い', 'Notes and requests about this site')}</a></p>
      ${rel.length ? `<section><h2>${L('あわせて読む', 'Related cases')}</h2><ul class="rows gap8" id="rel">${rel.map(k => row(by.get(k))).join('')}</ul></section>` : ''}
      ${i < 0 ? '' : `<nav class="turn gap48" aria-label="${L('前後の事件', 'Previous and next cases')}"><p class="sub">${L(`全${order.length}件中${i + 1}件目`, `Case ${i + 1} of ${order.length}`)}${ahead(prev, 'prev', L('前の事件', 'Previous case'))}${ahead(next, 'next', L('次の事件', 'Next case'))}</p><div class="two gap8">${prev ? `<a class="btn" id="prev"${said(prev, 'prev')} href="#read-${prev.id}">${L('前の事件', 'Previous case')}</a>` : ''}${next ? `<a class="btn" id="next"${said(next, 'next')} href="#read-${next.id}">${L('次の事件', 'Next case')}</a>` : ''}</div></nav>`}
      <p class="sub gap24">${L(`No.${c.id}（このサイトでの番号です。裁判所の事件番号とは別です）`, `No. ${c.id} (the number on this site, not the court’s case number)`)}</p></article>`, t.t);
    const r = document.getElementById('rel'); if (r) r.addEventListener('click', e => { if (e.target.closest('a[data-id]')) S.origin = S.origin || id; });
    for (const k of ['prev', 'next']) { const e = document.getElementById(k); if (e) e.addEventListener('click', () => { S.origin = ''; }); }
  };

  /* 言語を切り替える時に渡すもの。次の画面が受け取ったら、すぐ消える */
  const pass = () => { const at = [...document.querySelectorAll('#hits .row')].find(e => e.getBoundingClientRect().top >= 0);
    return { q: S.q, topic: S.topic, kind: S.kind, sk: S.sk, n: S.n, row: S.row, origin: S.origin, seen: S.seen, top: at && scrollY > 200 ? at.dataset.id : '' }; };
  return { list, read, has: id => by.has(id), carry: pass };
};
