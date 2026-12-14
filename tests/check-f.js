(function () {
  const R = String.raw;
  const out = document.createElement('pre');
  out.id = 'checkf-out';
  out.textContent = 'waiting';
  document.body.appendChild(out);
  let tries = 0;
  function run() {
    if (!(window.__drill && window.__drill.ready())) {
      if (++tries > 200) { out.textContent = 'MATHJAX NOT READY'; return; }
      setTimeout(run, 50);
      return;
    }
    const {equivalent: eq, canon} = window.__drill;
    const lines = [];
    let pass = 0, fail = 0;
    const expect = (name, got, want) => {
      if (got === want) pass++; else { fail++; lines.push('FAIL ' + name + ' (got ' + got + ')'); }
    };
    const accepts = (id, user) => {
      const p = FORMULAS.find((q) => q.id === id);
      return [p.tex, ...(p.alts || [])].some((t) => eq(user, t));
    };
    for (const p of FORMULAS) {
      expect('parse ' + p.id, canon(p.tex) !== null, true);
      expect('model ' + p.id, eq(LS.simulate(p.keys).text, p.tex), true);
      (p.alts || []).forEach((a, i) => expect('alt ' + p.id + '#' + i, canon(a) !== null, true));
      for (const m of String(p.given + ' ' + p.note).split('$').filter((_, i) => i % 2 === 1)) {
        expect('inline ' + p.id + ' ' + m, canon(m) !== null, true);
      }
    }
    // answers typed by hand from memory
    const ok = [
      ['h-comb', R`{}_nC_r=\frac{n!}{r!(n-r)!}`],
      ['h-comb', R`\binom nr=\frac{n!}{r!(n-r)!}`],
      ['h-product', R`\{f(x)g(x)\}'=f'(x)g(x)+f(x)g'(x)`],
      ['h-quadform', R`x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}`],
      ['h-sq', R`(a+b)^2=a^2+2ab+b^2`],
      ['h-log-base', R`\log_ab=\frac{\log_cb}{\log_ca}`],
      ['h-cond', R`P(B|A)=\frac{P(A\cap B)}{P(A)}`],
      ['h-variance', R`V(X)=E(X^2)-\{E(X)\}^2`],
      ['h-variance', R`V(X)=E(X^2)-(E(X))^2`],
      ['h-sine-law', R`\frac a{\sin A}=\frac b{\sin B}=\frac c{\sin C}=2R`],
      ['h-ftc', R`\int_a^b f(x)\,dx=[F(x)]_a^b`],
      ['h-amgm', R`a+b\ge2\sqrt{ab}`],
      ['h-inf-geo', R`\sum_{n=1}^\infty ar^{n-1}=\frac a{1-r}`],
      ['h-quotient', R`\left(\frac{f(x)}{g(x)}\right)'=\frac{f'(x)g(x)-f(x)g'(x)}{(g(x))^2}`],
      ['h-dup-comb', R`{}_nH_r={}_{n+r-1}C_r`],
      ['h-conf', R`\bar x-1.96\frac{\sigma}{\sqrt n}\le m\le\bar x+1.96\frac\sigma{\sqrt n}`],
    ];
    ok.forEach(([id, u], i) => expect('accept ' + i + ' ' + id, accepts(id, u), true));
    const bad = [
      ['h-quadform', R`x=\frac{-b\pm\sqrt{b^2-4ac}}{a}`],
      ['h-cos-law', R`a^2=b^2+c^2+2bc\cos A`],
      ['h-cond', R`P(B|A)=\frac{P(A\cap B)}{P(B)}`],
      ['h-geo-sum', R`S_n=\frac{a(r^n-1)}{r+1}`],
      ['h-add-cos', R`\cos(\alpha+\beta)=\cos\alpha\cos\beta+\sin\alpha\sin\beta`],
      ['h-d-trig', R`(\sin x)'=\cos x,\quad(\cos x)'=\sin x,\quad(\tan x)'=\sec^2x`],
    ];
    bad.forEach(([id, u], i) => expect('reject ' + i + ' ' + id, accepts(id, u), false));
    out.textContent = 'CHECKF pass=' + pass + ' fail=' + fail + '\n' + lines.join('\n');
  }
  run();
})();
