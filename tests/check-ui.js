(function () {
  const out = document.createElement('pre');
  out.id = 'ui-out';
  out.textContent = 'waiting';
  let tries = 0;
  const $ = (id) => document.getElementById(id);
  const lines = [];
  let pass = 0, fail = 0;
  const expect = (name, cond, info) => { if (cond) pass++; else { fail++; lines.push('FAIL ' + name + (info ? ' :: ' + info : '')); } };
  const ta = () => $('input');
  const press = (key, opts) => ta().dispatchEvent(new KeyboardEvent('keydown', Object.assign({key, bubbles: true, cancelable: true}, opts || {})));
  const typeKeys = (keys) => {
    const map = {'⇥': ['Tab'], '⇧⇥': ['Tab', true], '↵': ['Enter'], '⇧↵': ['Enter', true]};
    for (const seg of keys) {
      if (map[seg]) press(map[seg][0], {shiftKey: !!map[seg][1]});
      else for (const ch of seg) press(ch);
    }
  };
  const fits = (el) => {
    const svg = el.querySelector('mjx-container > svg');
    if (!svg) return 'no svg';
    const r = svg.getBoundingClientRect(), b = el.getBoundingClientRect();
    return (r.width <= b.width + 1 && el.scrollWidth <= el.clientWidth + 1) ? true : ('svg ' + Math.round(r.width) + ' box ' + Math.round(b.width) + ' scrollW ' + el.scrollWidth);
  };
  const noPageScroll = () => document.documentElement.scrollHeight <= window.innerHeight + 1;
  const pageInfo = () => 'scrollH ' + document.documentElement.scrollHeight + ' innerH ' + window.innerHeight + ' innerW ' + window.innerWidth;
  const chip = (id) => document.querySelector('#cats button[data-cat="' + id + '"]');

  async function run() {
    if (!(window.__drill && window.__drill.ready())) { if (++tries < 200) return setTimeout(run, 50); out.textContent = 'NOT READY'; document.body.appendChild(out); return; }
    const cur = () => window.__drill.current();

    // ---- drill book: filter changes must give a fresh random problem each time
    expect('starts in drill book', $('book-drill').getAttribute('aria-checked') === 'true');
    const allDrill = [...document.querySelectorAll('#cats button[data-cat]')].map((b) => b.dataset.cat);
    // keep only 'calc' on
    for (const c of allDrill) if (c !== 'calc') chip(c).click();
    expect('only calc selected', cur().cat === 'calc', cur().cat);
    const seen = new Set();
    let prev = cur().id, changedEveryTime = true;
    for (let i = 0; i < 16; i++) {
      // toggle 'basic' on and off: each click should draw a new problem from the active range
      chip('basic').click();
      const a = cur();
      if (a.id === prev) changedEveryTime = false;
      prev = a.id; seen.add(a.id);
      chip('basic').click();
      const b = cur();
      expect('after removing basic the problem is from calc ' + i, b.cat === 'calc', b.id);
      if (b.id === prev) changedEveryTime = false;
      prev = b.id; seen.add(b.id);
    }
    expect('problem changes on every filter click', changedEveryTime);
    expect('filter clicks give many different problems', seen.size >= 10, 'distinct ' + seen.size);
    // typed something: filter change keeps the current problem
    press('x');
    const keep = cur().id;
    chip('symbol').click();
    expect('typing in progress keeps problem', cur().id === keep);
    chip('symbol').click();
    press('Backspace');
    for (const c of allDrill) if (c !== 'calc') chip(c).click();

    // ---- long problem: fit and one-screen layout with the result shown
    for (const c of allDrill) if (c !== 'long' && chip(c).getAttribute('aria-pressed') === 'true') { if (c === 'calc') { chip('long').click(); } chip(c).click(); }
    if (chip('long').getAttribute('aria-pressed') !== 'true') chip('long').click();
    for (const c of allDrill) if (c !== 'long' && chip(c).getAttribute('aria-pressed') === 'true') chip(c).click();
    let worstFit = true;
    for (let i = 0; i < 15; i++) {
      const p = cur();
      const f = fits($('target'));
      if (f !== true) { worstFit = false; lines.push('  target overflow ' + p.id + ' ' + f); }
      $('btn-skip').click();
      $('btn-next').click();
    }
    expect('every long problem fits the problem box', worstFit);
    const lp = cur();
    typeKeys(lp.keys);
    press('Enter', {ctrlKey: true});
    expect('long problem answered correctly', $('verdict').textContent === '정답', lp.id + ' ' + $('verdict').textContent);
    await new Promise((r) => setTimeout(r, 250));  // the preview re-renders on the next frame + 60 ms
    expect('preview fits after submit', fits($('preview')) === true, String(fits($('preview'))));
    expect('one screen with long result (' + lp.id + ')', noPageScroll(), pageInfo());
    lines.push('INFO drill long result: ' + pageInfo());

    // ---- formula book: Ctrl+/ reveals, then hints
    $('book-formula').click();
    expect('formula book on', document.body.dataset.book === 'formula');
    expect('target hidden before reveal', $('target').hidden && !$('target-ph').hidden);
    press('/', {ctrlKey: true, code: 'Slash'});
    expect('Ctrl+/ reveals formula', !$('target').hidden && $('btn-reveal').hidden);
    expect('hint still closed after first Ctrl+/', $('hint').hidden);
    press('/', {ctrlKey: true, code: 'Slash'});
    expect('second Ctrl+/ opens hint', !$('hint').hidden);
    // formula filter change also redraws
    const fprev = cur().id;
    $('btn-skip').click(); $('btn-next').click();
    const fbefore = cur().id;
    chip('h-prob').click();
    expect('formula filter click draws new problem', cur().id !== fbefore, fbefore + ' -> ' + cur().id);
    chip('h-prob').click();
    // every formula fits once revealed
    let ffit = true, n = 0;
    const fcats = [...document.querySelectorAll('#cats button[data-cat]')];
    for (let i = 0; i < 60; i++) {
      press('/', {ctrlKey: true, code: 'Slash'});
      const f = fits($('target'));
      if (f !== true) { ffit = false; lines.push('  formula overflow ' + cur().id + ' ' + f); }
      n++;
      $('btn-skip').click(); $('btn-next').click();
    }
    expect('formulas fit when revealed (' + n + ' checked)', ffit);
    // answer the longest formula and check one-screen
    const fp = cur();
    press('/', {ctrlKey: true, code: 'Slash'});
    typeKeys(fp.keys);
    press('Enter', {ctrlKey: true});
    expect('one screen with formula result (' + fp.id + ')', noPageScroll(), pageInfo());
    lines.push('INFO formula result: ' + pageInfo() + ' (' + fp.id + ')');

    out.textContent = 'UI pass=' + pass + ' fail=' + fail + '\n' + lines.join('\n');
    document.body.appendChild(out);
  }
  setTimeout(run, 100);
})();
