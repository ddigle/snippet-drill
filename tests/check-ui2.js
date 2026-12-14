(function () {
  const out = document.createElement('pre');
  out.id = 'ui2-out';
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const press = (key, opts) => $('input').dispatchEvent(new KeyboardEvent('keydown', Object.assign({key, bubbles: true, cancelable: true}, opts || {})));
  const typeKeys = (keys) => {
    const map = {'⇥': ['Tab'], '⇧⇥': ['Tab', true], '↵': ['Enter'], '⇧↵': ['Enter', true]};
    for (const seg of keys) {
      if (map[seg]) press(map[seg][0], {shiftKey: !!map[seg][1]});
      else if (seg === '⇧Home') { const t = $('input'); t.setSelectionRange(0, t.selectionEnd); document.dispatchEvent(new Event('selectionchange')); }
      else for (const ch of seg) press(ch);
    }
  };
  const fits = (el) => {
    const svg = el.querySelector('mjx-container > svg');
    if (!svg) return 'no svg';
    const r = svg.getBoundingClientRect(), b = el.getBoundingClientRect();
    return (r.width <= b.width + 1 && el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1) ? true : ('svg ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' box ' + Math.round(b.width) + 'x' + Math.round(b.height));
  };
  async function sweep(book, label) {
    $('book-' + book).click();
    await wait(30);
    const n = book === 'drill' ? PROBLEMS.length : FORMULAS.length;
    const seen = new Set();
    let maxOver = -Infinity, worst = '', wrong = 0;
    const overflow = [];
    for (let i = 0; i < n; i++) {
      const p = window.__drill.current();
      seen.add(p.id);
      typeKeys(p.keys);
      press('Enter', {ctrlKey: true});
      await wait(120);
      if (!/정답/.test($('verdict').textContent)) { wrong++; if (wrong < 6) overflow.push('WRONG ' + p.id + ' typed=' + JSON.stringify($('input').value)); }
      // compare with the window height at the same moment: headless Edge can change it mid-run
      const over = document.documentElement.scrollHeight - window.innerHeight;
      if (over > maxOver) { maxOver = over; worst = p.id + ' at ' + window.innerWidth + 'x' + window.innerHeight; }
      const ft = fits($('target')), fp = fits($('preview'));
      if (ft !== true) overflow.push('target ' + p.id + ' ' + ft);
      if (fp !== true) overflow.push('preview ' + p.id + ' ' + fp);
      $('btn-next').click();
      await wait(5);
    }
    return label + ': covered ' + seen.size + '/' + n + ', wrong ' + wrong + ', page taller than window by at most ' + maxOver + 'px (' + worst + ')' +
      (maxOver <= 1 ? ' -> NO SCROLL' : ' -> SCROLLS') + '\n  overflow: ' + (overflow.length ? overflow.join('\n  ') : 'none');
  }
  let tries = 0;
  async function run() {
    if (!(window.__drill && window.__drill.ready())) { if (++tries < 200) return setTimeout(run, 50); return; }
    const a = await sweep('drill', 'drill');
    const b = await sweep('formula', 'formula');
    out.textContent = 'UI2 ' + window.innerWidth + 'x' + window.innerHeight + '\n' + a + '\n' + b;
    document.body.appendChild(out);
  }
  setTimeout(run, 100);
})();
