(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const SPECIAL_LABEL = {'⇥': 'Tab', '⇧⇥': 'Shift+Tab', '↵': 'Enter', '⇧↵': 'Shift+Enter', '⇧Home': 'Shift+Home', '⌫': 'Backspace'};
  const FCATS = typeof FORMULA_CATS !== 'undefined' ? FORMULA_CATS : [];
  const FLIST = typeof FORMULAS !== 'undefined' ? FORMULAS : [];
  const CAT_LABEL = Object.fromEntries([...CATEGORIES, ...FCATS].map((c) => [c.id, c.label]));
  const CAT_COURSE = Object.fromEntries(FCATS.map((c) => [c.id, c.course]));
  for (const f of FLIST) if (!f.lvl) { const n = LS.keyCount(f.keys); f.lvl = n <= 14 ? 1 : n <= 32 ? 2 : 3; }

  // ------------------------------------------------------------ storage
  const STORE_KEY = 'snippet-drill-v1';
  let store = {};
  try { store = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { store = {}; }
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* storage unavailable */ } };
  store.per = store.per && typeof store.per === 'object' ? store.per : {};
  store.cats = Array.isArray(store.cats) ? store.cats.filter((c) => CAT_LABEL[c]) : [];
  if (!store.cats.length) store.cats = CATEGORIES.map((c) => c.id);
  // categories added after a visitor saved their filter start switched on
  const OLD_CATS = ['basic', 'symbol', 'calc', 'struct', 'mix'];
  const known = Array.isArray(store.known) ? store.known : OLD_CATS;
  for (const c of CATEGORIES) if (!known.includes(c.id) && !store.cats.includes(c.id)) store.cats.push(c.id);
  store.known = CATEGORIES.map((c) => c.id);
  store.mode = store.mode === 'raw' ? 'raw' : 'snip';
  // two books: copy a shown formula ('drill') or recall a formula from its name ('formula')
  store.book = store.book === 'formula' && FLIST.length ? 'formula' : 'drill';
  store.fcats = Array.isArray(store.fcats) ? store.fcats.filter((c) => CAT_COURSE[c] !== undefined) : [];
  if (!store.fcats.length) store.fcats = FCATS.map((c) => c.id);
  const isFormula = () => store.book === 'formula';
  const activeCats = () => (isFormula() ? FCATS : CATEGORIES);
  const activeList = () => (isFormula() ? FLIST : PROBLEMS);
  const activeSel = () => (isFormula() ? store.fcats : store.cats);

  // ------------------------------------------------------------ state
  const engine = new LS.Engine({enabled: store.mode === 'snip'});
  const ta = $('input');
  const backdrop = $('backdrop');
  const session = {n: 0, correct: 0, streak: 0, times: []};
  let queue = [];
  let current = null;
  let phase = 'answering';
  let started = 0;
  let keystrokes = 0;
  let hintUsed = false;
  let problemNo = 0;
  let imeSeen = false;
  let lastResult = null;
  let revealed = false;

  // ------------------------------------------------------------ MathJax
  let mjReady = false;
  window.__drillMathJaxReady = () => {
    mjReady = true;
    // tex2svg alone never installs MathJax's own CSS; without it the hidden
    // assistive MathML paints (stray fraction bars, formulas pushed down).
    if (!document.getElementById('MJX-SVG-styles') && MathJax.svgStylesheet) {
      try { document.head.appendChild(MathJax.svgStylesheet()); } catch (e) { /* render without it */ }
    }
    if (current) drawProblem();
    schedulePreview();
    if (lastResult) drawResult(lastResult);
  };
  if (window.MathJax && MathJax.startup && MathJax.startup.promise && MathJax.tex2svg) window.__drillMathJaxReady();

  function renderInto(el, tex) {
    if (!mjReady) { el.innerHTML = '<code class="raw-tex">' + esc(tex) + '</code>'; return; }
    try {
      const node = MathJax.tex2svg(tex, {display: true});
      el.replaceChildren(node);
      if (node.querySelector('[data-mml-node="merror"]')) el.classList.add('has-error'); else el.classList.remove('has-error');
    } catch (e) {
      el.innerHTML = '<code class="raw-tex">' + esc(tex) + '</code>';
    }
    if (el.dataset.fit) fitMath(el);
  }
  // Scale a rendered formula to its box so nothing scrolls. On big screens the box size comes from the
  // one-screen layout (and short formulas may grow a little); otherwise width plus a data-maxh cap.
  const WIDE = matchMedia('(min-width: 1021px) and (min-height: 600px)');
  function fitMath(el) {
    el.style.fontSize = '';
    const svg = el.querySelector('mjx-container > svg');
    if (!svg || !el.clientWidth) return;
    const cs = getComputedStyle(el);
    const availW = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4;
    const availH = WIDE.matches ? el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 4 : parseFloat(el.dataset.maxh || '0');
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height || availW <= 0) return;
    let ratio = availW / r.width;
    if (availH > 0) ratio = Math.min(ratio, availH / r.height);
    ratio = Math.min(ratio, WIDE.matches ? parseFloat(el.dataset.grow || '1') : 1);
    if (Math.abs(ratio - 1) > 0.01) el.style.fontSize = (parseFloat(cs.fontSize) * Math.max(ratio, 0.3)) + 'px';
  }
  // refit when a box changes size; in the flowing (small-screen) layout only width counts, so
  // shrinking the formula cannot trigger itself again
  if (window.ResizeObserver) {
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const w = Math.round(e.contentRect.width), h = Math.round(e.contentRect.height);
        const key = WIDE.matches ? w + 'x' + h : String(w);
        if (e.target._fitKey !== key) { e.target._fitKey = key; fitMath(e.target); }
      }
    });
    ro.observe($('target'));
    ro.observe($('preview'));
  } else {
    window.addEventListener('resize', () => { fitMath($('target')); fitMath($('preview')); });
  }
  // prose with inline $...$ math (formula names, conditions, notes)
  function renderMixed(el, text) {
    el.replaceChildren();
    String(text || '').split(/\$([^$]+)\$/).forEach((part, i) => {
      if (i % 2 === 0) { if (part) el.appendChild(document.createTextNode(part)); return; }
      if (!mjReady) { el.appendChild(document.createTextNode(part.trim())); return; }
      try { el.appendChild(MathJax.tex2svg(part, {display: false})); } catch (e) { el.appendChild(document.createTextNode(part.trim())); }
    });
  }

  function prep(t) {
    return t
      .replace(/\\(?:dd|differential)(?![A-Za-z])/g, 'd ')
      .replace(/\\mathrm\{d\}/g, 'd ')
      .replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|biggl|biggr|Biggl|Biggr|bigg|Bigg|big|Big)(?![A-Za-z])/g, '')
      .replace(/\\\\|\\[,;:! ]/g, (m) => (m === '\\\\' ? m : ' '))
      .replace(/\\(?:quad|qquad|displaystyle|limits|nolimits)(?![A-Za-z])/g, ' ')
      .replace(/\\(?:lvert|rvert|vert|mid)(?![A-Za-z])/g, '|')
      .replace(/\\(?:lVert|rVert|Vert)(?![A-Za-z])/g, '\\|')
      .replace(/\\[dt]frac(?![A-Za-z])/g, '\\frac');
  }
  function canon(tex) {
    const t = prep(tex);
    if (!mjReady) return t.replace(/\s+/g, '');
    let mml;
    try { mml = MathJax.tex2mml(t, {display: true}); } catch (e) { return null; }
    if (/<merror/.test(mml)) return null;
    return mml
      .replace(/<annotation[\s\S]*?<\/annotation>/g, '')
      .replace(/<\/?(?:math|semantics|mrow|mstyle|mpadded)\b[^>]*>/g, '')
      .replace(/<mspace\b[^>]*\/>/g, '')
      .replace(/<mspace\b[^>]*>\s*<\/mspace>/g, '')
      .replace(/<(\w+)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>/g, (m, tag, attrs, sl) => {
        // upright vs italic letters do not matter here (nCr written with or without \mathrm)
        const v = /\smathvariant="([^"]*)"/.exec(attrs);
        const keep = v && v[1] !== 'normal' && v[1] !== 'italic';
        return '<' + tag + (keep ? ' v="' + v[1] + '"' : '') + sl + '>';
      })
      .replace(/<mtext>([^<]*)<\/mtext>/g, (m, s) => '<mtext>' + s.replace(/&#xA0;|&nbsp;| |\s/g, '') + '</mtext>')
      .replace(/\s+/g, '');
  }
  function equivalent(a, b) {
    const x = canon(a);
    return x !== null && x === canon(b);
  }
  window.__drill = {equivalent, canon, ready: () => mjReady, current: () => current};

  // ------------------------------------------------------------ queue
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function refill() {
    // fully random order (an easy-first sort made the same few problems open every round)
    const sel = activeSel();
    const pool = shuffle(activeList().filter((p) => sel.includes(p.cat)));
    if (current && pool.length > 1 && pool[0].id === current.id) pool.push(pool.shift());
    queue = pool;
  }
  function nextProblem() {
    if (!queue.length) refill();
    current = queue.shift();
    problemNo++;
    phase = 'answering';
    started = 0; keystrokes = 0; hintUsed = false; lastResult = null;
    engine.reset('');
    ta.readOnly = false;
    $('result').hidden = true;
    $('res-empty').hidden = false;
    $('preview').classList.remove('ok', 'ng');
    $('pv-cap').textContent = '미리보기';
    $('hint').hidden = true;
    $('btn-hint').disabled = false;
    $('btn-skip').disabled = false;
    $('p-label').textContent = `문제 ${problemNo} · ${CAT_LABEL[current.cat]}`;
    $('p-lvl').textContent = '●'.repeat(current.lvl) + '○'.repeat(3 - current.lvl);
    $('p-lvl').setAttribute('aria-label', `난이도 ${current.lvl}/3`);
    $('hint').textContent = current.tip;
    revealed = false;
    drawProblem();
    sync();
    ta.focus({preventScroll: true});
  }
  // formula book: name, conditions and note first; the formula itself only after 공식 보기 or submit
  function drawProblem() {
    const f = isFormula();
    $('fcard').hidden = !f;
    $('fnote').hidden = !f;
    const showTarget = !f || revealed || phase === 'result';
    $('target').hidden = !showTarget;
    $('target-ph').hidden = showTarget;
    $('btn-reveal').hidden = showTarget;
    $('btn-hint').title = f && !showTarget ? '스니펫 힌트' : '스니펫 힌트 (Ctrl + /)';
    if (showTarget) renderInto($('target'), current.tex);
    if (!f) return;
    $('f-name').textContent = current.name;
    renderMixed($('f-given'), current.given);
    renderMixed($('f-note'), current.note);
    $('f-course').textContent = CAT_COURSE[current.cat] || '';
  }
  // Ctrl + /: first shows the formula (formula book), then the snippet hint
  function revealOrHint() {
    if (phase !== 'answering') return;
    if (isFormula() && !revealed) {
      revealed = true;
      drawProblem();
      drawStatus();
    } else {
      hintUsed = true;
      $('hint').hidden = false;
    }
    ta.focus({preventScroll: true});
  }

  // ------------------------------------------------------------ editor view
  function sync() {
    if (ta.value !== engine.text) ta.value = engine.text;
    if (document.activeElement === ta) ta.setSelectionRange(engine.selStart, engine.selEnd);
    autosize();
    // the box stops growing on big screens; keep the caret in view when typing at the end
    if (engine.selEnd >= engine.text.length && ta.scrollHeight > ta.clientHeight) ta.scrollTop = ta.scrollHeight;
    drawBackdrop();
    schedulePreview();
    drawStatus();
  }
  function autosize() {
    ta.style.height = 'auto';
    ta.style.height = ta.scrollHeight + 'px';
  }
  function drawBackdrop() {
    const text = engine.text;
    const marks = engine.enabled && phase === 'answering' ? engine.placeholders().sort((a, b) => a.from - b.from) : [];
    let html = '';
    let pos = 0;
    for (const m of marks) {
      if (m.from < pos) continue;
      html += esc(text.slice(pos, m.from));
      html += m.from === m.to ? '<span class="slot"></span>' : '<mark class="ph">' + esc(text.slice(m.from, m.to)) + '</mark>';
      pos = m.to;
    }
    backdrop.innerHTML = html + esc(text.slice(pos)) + '\n';
    backdrop.scrollTop = ta.scrollTop;
  }
  function drawStatus() {
    const st = $('status');
    if (phase !== 'answering') { st.innerHTML = ''; return; }
    const parts = [];
    const n = engine.enabled ? engine.pendingStops() : 0;
    if (n > 0) parts.push(`<span><kbd>Tab</kbd> 으로 갈 칸 ${n}개 남음</span>`);
    if (engine.enabled && engine.inMatrix()) {
      parts.push('<span>행렬 안: <kbd>Tab</kbd> 다음 칸 · <kbd>Enter</kbd> 다음 줄 · <kbd>Shift</kbd>+<kbd>Enter</kbd> 밖으로</span>');
      parts.push('<span><kbd>Ctrl</kbd>+<kbd>Enter</kbd> 제출</span>');
    } else parts.push('<span><kbd>Enter</kbd> 제출</span>');
    if (isFormula() && !revealed) parts.push('<span><kbd>Ctrl</kbd>+<kbd>/</kbd> 공식 보기</span>');
    if (imeSeen) parts.push('<span class="warn">한글 입력 상태예요. 한/영 키로 영문으로 바꿔 주세요.</span>');
    st.innerHTML = parts.join('');
  }
  let pvFrame = 0;
  function schedulePreview() {
    if (pvFrame) return;
    // next frame, or a short timer when frames are not being drawn (background tab)
    let timer = 0;
    const draw = () => {
      if (!pvFrame) return;
      cancelAnimationFrame(pvFrame); clearTimeout(timer);
      pvFrame = 0;
      drawPreview();
    };
    pvFrame = requestAnimationFrame(draw);
    timer = setTimeout(draw, 60);
  }
  ta.addEventListener('scroll', () => { backdrop.scrollTop = ta.scrollTop; });
  function drawPreview() {
    const t = engine.text;
    const pv = $('preview');
    if (!t.trim()) { pv.classList.remove('has-error'); pv.style.fontSize = ''; pv.innerHTML = '<span class="empty">입력한 수식이 여기에 렌더링돼요</span>'; return; }
    renderInto(pv, t);
  }

  // ------------------------------------------------------------ input handling
  function readSel() { engine.select(ta.selectionStart, ta.selectionEnd); }
  function act(fn) {
    if (!started) started = performance.now();
    keystrokes++;
    if (fn) fn();
    sync();
  }

  ta.addEventListener('keydown', (ev) => {
    if (phase !== 'answering') {
      if (ev.key === 'Enter') { ev.preventDefault(); nextProblem(); }
      return;
    }
    if (ev.isComposing || ev.key === 'Process' || ev.keyCode === 229) { if (!imeSeen) { imeSeen = true; drawStatus(); } return; }
    if (ev.key === 'Unidentified' || ev.key === 'Dead') return;
    const mod = ev.ctrlKey || ev.metaKey;
    readSel();
    if (mod && !ev.altKey) {
      const k = ev.key.toLowerCase();
      if (k === 'z' && !ev.shiftKey) { ev.preventDefault(); engine.undo(); sync(); return; }
      if ((k === 'z' && ev.shiftKey) || k === 'y') { ev.preventDefault(); engine.redo(); sync(); return; }
      if (ev.key === 'Enter') { ev.preventDefault(); submit(false); return; }
      if (ev.key === 'Backspace') { ev.preventDefault(); act(() => engine.backspace(true)); return; }
      if (ev.key === 'Delete') { ev.preventDefault(); act(() => engine.del(true)); return; }
      return;
    }
    if (ev.altKey && !ev.ctrlKey) return;
    switch (ev.key) {
      case 'Tab': ev.preventDefault(); act(() => engine.tab(ev.shiftKey)); return;
      case 'Enter': {
        ev.preventDefault();
        if (engine.enter(ev.shiftKey) === 'submit') submit(false); else act(null);
        return;
      }
      case 'Backspace': ev.preventDefault(); act(() => engine.backspace(false)); return;
      case 'Delete': ev.preventDefault(); act(() => engine.del(false)); return;
      default: break;
    }
    if ([...ev.key].length === 1) {
      if (imeSeen) { imeSeen = false; }
      ev.preventDefault();
      act(() => engine.key(ev.key));
    }
  });

  // phones and tablets often report keys as "Unidentified"; take the text here instead
  ta.addEventListener('beforeinput', (ev) => {
    if (phase !== 'answering') { ev.preventDefault(); return; }
    if (ev.isComposing || ev.inputType === 'insertCompositionText') return;
    if (ev.inputType === 'insertText' && ev.data) {
      ev.preventDefault();
      readSel();
      for (const ch of ev.data) act(() => engine.key(ch));
    } else if (ev.inputType === 'insertLineBreak') {
      ev.preventDefault();
      readSel();
      if (engine.enter(false) === 'submit') submit(false); else act(null);
    }
  });

  ta.addEventListener('input', () => {
    if (phase !== 'answering') return;
    if (!started) started = performance.now();
    engine.external(ta.value, ta.selectionStart, ta.selectionEnd);
    sync();
  });
  document.addEventListener('selectionchange', () => {
    if (document.activeElement !== ta || phase !== 'answering') return;
    engine.select(ta.selectionStart, ta.selectionEnd);
    drawBackdrop();
    drawStatus();
  });

  // ------------------------------------------------------------ submit & result
  function submit(skipped) {
    if (phase !== 'answering') return;
    const user = engine.text;
    if (!skipped && !user.trim()) { flashStatus('아직 입력한 게 없어요.'); return; }
    const ms = started ? performance.now() - started : 0;
    const answers = [current.tex, ...(current.alts || [])];
    const ok = !skipped && answers.some((t) => equivalent(user, t));
    const formula = isFormula();
    const peeked = formula && revealed;
    phase = 'result';
    ta.readOnly = true;
    $('btn-hint').disabled = true;
    $('btn-skip').disabled = true;

    const rec = store.per[current.id] || (store.per[current.id] = {a: 0, c: 0});
    rec.a++;
    if (ok) {
      rec.c++;
      if (formula && !peeked) rec.r = (rec.r || 0) + 1;
      if (!rec.best || ms < rec.best) rec.best = Math.round(ms);
    }
    save();
    session.n++;
    if (ok) { session.correct++; session.times.push(ms); session.streak = hintUsed || peeked ? session.streak : session.streak + 1; }
    else { session.streak = 0; queue.splice(Math.min(3, queue.length), 0, current); }
    // looked it up: bring it back later to try from memory
    if (ok && peeked) queue.splice(Math.min(6, queue.length), 0, current);

    lastResult = {ok, skipped, user, ms, keys: keystrokes, hint: hintUsed, problem: current, formula, peeked, self: false};
    drawProblem();
    drawResult(lastResult);
    drawStats();
    drawBackdrop();
    drawStatus();
    $('result').hidden = false;
    $('res-empty').hidden = true;
    $('btn-next').focus({preventScroll: true});
    $('result').scrollIntoView({block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }

  function drawResult(r) {
    const p = r.problem;
    const verdict = $('verdict');
    let word = r.skipped ? '건너뜀' : (r.ok ? '정답' : '오답');
    if (r.formula && r.ok) word = r.self ? '정답 · 직접 확인' : (r.peeked ? '정답 · 공식 보고' : '정답 · 외워서');
    verdict.textContent = word;
    verdict.className = 'pill ' + (r.ok ? (r.formula && r.peeked ? 'mid' : 'good') : 'bad');
    const model = LS.keyCount(p.keys);
    const meta = [];
    if (!r.skipped) {
      meta.push(`${(r.ms / 1000).toFixed(1)}초`);
      meta.push(`${r.keys}타 (모범 ${model}타)`);
    }
    if (r.hint) meta.push('힌트 사용');
    if (!r.ok && !r.skipped) meta.push('이 문제는 잠시 뒤 다시 나와요');
    if (r.ok && r.peeked) meta.push('외워서 풀도록 잠시 뒤 다시 나와요');
    $('verdict-meta').textContent = meta.join(' · ');
    $('btn-self').hidden = !(r.formula && !r.ok && !r.skipped && r.user.trim() && canon(r.user) !== null);
    // the answer stays on top in the problem box; the preview below becomes "내 입력" with a verdict border
    const typed = !r.skipped && r.user.trim();
    $('err-note').hidden = !(typed && canon(r.user) === null);
    $('pv-cap').textContent = typed ? '내 입력' : '미리보기';
    $('preview').classList.toggle('ok', !!typed && r.ok);
    $('preview').classList.toggle('ng', !!typed && !r.ok);
    $('model-count').textContent = `${model}타`;
    $('chips').innerHTML = chipsHTML(p.keys);
    $('tip').textContent = p.tip;
    $('src').textContent = p.tex;
    const dd = $('dd-note');
    if (r.ok && /\\dd/.test(p.tex) && !/\\dd/.test(r.user)) {
      dd.hidden = false;
      dd.innerHTML = '정답으로 처리했어요. 다만 LaTeX Math로 계산하려면 <code>dx</code> 대신 <code>\\dd x</code>를 써야 해요.';
    } else dd.hidden = true;
  }

  const expansionCache = new Map();
  function expansionOf(seg) {
    if (!expansionCache.has(seg)) {
      let out = seg;
      try { out = LS.simulate([seg]).text; } catch (e) { out = seg; }
      expansionCache.set(seg, out);
    }
    return expansionCache.get(seg);
  }
  function chipsHTML(keys) {
    return keys.map((seg) => {
      if (LS.SPECIAL.has(seg)) return `<kbd class="key">${SPECIAL_LABEL[seg]}</kbd>`;
      const shown = esc(seg).replace(/ /g, '<span class="sp" aria-label="스페이스">␣</span>');
      const out = expansionOf(seg);
      if (out === seg) return `<span class="chip"><span class="trig">${shown}</span></span>`;
      return `<span class="chip snip"><span class="trig">${shown}</span><span class="exp">${esc(out.replace(/\n/g, ' '))}</span></span>`;
    }).join('<span class="then" aria-hidden="true"></span>');
  }

  let flashTimer = 0;
  function flashStatus(msg) {
    const st = $('status');
    st.innerHTML = `<span class="warn">${esc(msg)}</span>`;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(drawStatus, 1800);
  }

  // ------------------------------------------------------------ stats
  function drawStats() {
    $('st-correct').textContent = `${session.correct} / ${session.n}`;
    $('st-streak').textContent = String(session.streak);
    const t = session.times;
    $('st-time').textContent = t.length ? `${(t.reduce((a, b) => a + b, 0) / t.length / 1000).toFixed(1)}초` : '–';
    const f = isFormula();
    $('bars-h').textContent = f ? '과목별 외운 공식 (보지 않고 맞힌 공식 수)' : '범위별 누적 정답률';
    const rows = activeCats().map((c) => {
      let pct, label;
      if (f) {
        const items = FLIST.filter((p) => p.cat === c.id);
        const m = items.filter((p) => store.per[p.id] && store.per[p.id].r).length;
        pct = items.length ? Math.round((m / items.length) * 100) : 0;
        label = `${m} / ${items.length}`;
      } else {
        let a = 0, ok = 0;
        for (const p of PROBLEMS) if (p.cat === c.id && store.per[p.id]) { a += store.per[p.id].a; ok += store.per[p.id].c; }
        pct = a ? Math.round((ok / a) * 100) : 0;
        label = a ? `${pct}% · ${ok}/${a}` : '기록 없음';
      }
      return `<li><span class="bar-label">${esc(c.label)}</span><span class="bar" aria-hidden="true"><span style="width:${pct}%"></span></span><span class="bar-num">${label}</span></li>`;
    });
    $('cat-bars').innerHTML = rows.join('');
  }

  // ------------------------------------------------------------ controls
  function drawCats() {
    const list = activeList(), sel = activeSel();
    $('cats').innerHTML = activeCats().map((c) => {
      const n = list.filter((p) => p.cat === c.id).length;
      const on = sel.includes(c.id);
      return `<button type="button" class="cat" data-cat="${c.id}" aria-pressed="${on}">${esc(c.label)}<span class="n">${n}</span></button>`;
    }).join('');
  }
  $('cats').addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-cat]');
    if (!b) return;
    const id = b.dataset.cat;
    const sel = activeSel();
    const on = sel.includes(id);
    if (on && sel.length === 1) { flashStatus('범위는 하나 이상 골라야 해요.'); return; }
    const next = on ? sel.filter((c) => c !== id) : [...sel, id];
    if (isFormula()) store.fcats = next; else store.cats = next;
    save();
    drawCats();
    queue = [];
    // a new random problem from the new range right away (unless something is already typed)
    if (phase === 'answering') {
      if (!started) { problemNo--; nextProblem(); }
      else flashStatus('지금 문제를 마치면 바뀐 범위에서 나와요.');
    }
  });

  function setMode(mode) {
    store.mode = mode;
    save();
    engine.enabled = mode === 'snip';
    engine.groups = [];
    engine.index = 0;
    $('mode-snip').setAttribute('aria-checked', String(mode === 'snip'));
    $('mode-raw').setAttribute('aria-checked', String(mode === 'raw'));
    document.body.dataset.mode = mode;
    sync();
    if (phase === 'answering') ta.focus({preventScroll: true});
  }
  $('mode-snip').addEventListener('click', () => setMode('snip'));
  $('mode-raw').addEventListener('click', () => setMode('raw'));

  $('btn-hint').addEventListener('click', () => {
    if (phase !== 'answering') return;
    hintUsed = true;
    $('hint').hidden = false;
    ta.focus({preventScroll: true});
  });
  $('btn-skip').addEventListener('click', () => submit(true));
  $('btn-reveal').addEventListener('click', revealOrHint);
  // recall answers can be right in a different but equivalent form; let the learner overrule
  $('btn-self').addEventListener('click', () => {
    const r = lastResult;
    if (!r || r.ok || !r.formula) return;
    r.ok = true; r.self = true;
    const rec = store.per[r.problem.id];
    if (rec) { rec.c++; if (!r.peeked) rec.r = (rec.r || 0) + 1; }
    save();
    session.correct++; session.times.push(r.ms);
    const i = queue.indexOf(r.problem);
    if (i >= 0) queue.splice(i, 1);
    if (r.peeked) queue.splice(Math.min(6, queue.length), 0, r.problem);
    drawResult(r);
    drawStats();
    $('btn-next').focus({preventScroll: true});
  });
  function setBook(b) {
    if (b === store.book || (b === 'formula' && !FLIST.length)) return;
    store.book = b;
    save();
    drawBook();
    queue = []; current = null; problemNo = 0;
    drawCats();
    drawStats();
    nextProblem();
  }
  function drawBook() {
    document.body.dataset.book = store.book;
    $('book-drill').setAttribute('aria-checked', String(store.book === 'drill'));
    $('book-formula').setAttribute('aria-checked', String(store.book === 'formula'));
  }
  $('book-drill').addEventListener('click', () => setBook('drill'));
  $('book-formula').addEventListener('click', () => setBook('formula'));
  $('btn-next').addEventListener('click', () => nextProblem());
  $('btn-copy').addEventListener('click', () => {
    const text = $('src').textContent;
    const done = () => { $('btn-copy').textContent = '복사됨'; setTimeout(() => { $('btn-copy').textContent = '복사'; }, 1400); };
    const fallback = () => { const r = document.createRange(); r.selectNodeContents($('src')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    } catch (e) { fallback(); }
  });
  let resetArmed = 0;
  $('btn-reset').addEventListener('click', () => {
    const b = $('btn-reset');
    if (!resetArmed) {
      b.textContent = '한 번 더 누르면 지워져요';
      resetArmed = setTimeout(() => { resetArmed = 0; b.textContent = '누적 기록 지우기'; }, 3000);
      return;
    }
    clearTimeout(resetArmed); resetArmed = 0;
    store.per = {};
    save();
    b.textContent = '지웠어요';
    setTimeout(() => { b.textContent = '누적 기록 지우기'; }, 1400);
    drawStats();
  });
  document.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && (ev.code === 'Slash' || ev.key === '/')) {
      ev.preventDefault();
      revealOrHint();
      return;
    }
    if (phase === 'result' && ev.key === 'Enter' && document.activeElement !== ta && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) {
      ev.preventDefault();
      nextProblem();
    }
  });

  // ------------------------------------------------------------ start
  document.body.dataset.mode = store.mode;
  if (!FLIST.length) $('books').hidden = true;
  drawBook();
  $('mode-snip').setAttribute('aria-checked', String(store.mode === 'snip'));
  $('mode-raw').setAttribute('aria-checked', String(store.mode === 'raw'));
  drawCats();
  drawStats();
  nextProblem();
})();
