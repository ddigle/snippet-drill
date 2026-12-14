(function () {
  const R = String.raw;
  const out = document.createElement('pre');
  out.id = 'check-out';
  out.textContent = 'waiting';
  document.body.appendChild(out);
  let tries = 0;
  function run() {
    if (!(window.__drill && window.__drill.ready())) {
      if (++tries > 200) { out.textContent = 'MATHJAX NOT READY'; return; }
      setTimeout(run, 50);
      return;
    }
    const eq = window.__drill.equivalent;
    const lines = [];
    let pass = 0, fail = 0;
    const expect = (name, got, want) => {
      if (got === want) pass++; else { fail++; lines.push('FAIL ' + name + ' (got ' + got + ')'); }
    };
    const tex = (id) => PROBLEMS.find((q) => q.id === id).tex;
    for (const p of PROBLEMS) {
      const typed = LS.simulate(p.keys).text;
      expect('model ' + p.id, eq(typed, p.tex), true);
      expect('self ' + p.id, eq(p.tex, p.tex), true);
    }
    const accept = [
      [R`\frac{1}{x^2}`, R`\frac{1}{x^{2}}`],
      [R`\int_0^1 x^2 \,dx = \frac13`, R`\int_{0}^{1} x^{2} \, \dd x = \frac{1}{3}`],
      [R`\left(\frac ab\right)^2`, R`\left( \frac{a}{b} \right)^{2}`],
      [R`(\frac{a}{b})^2`, R`\left( \frac{a}{b} \right)^{2}`],
      [R`|x-1|<\epsilon`, R`\lvert x - 1 \rvert < \epsilon`],
      [R`\{x\in\mathbb R\mid x>0\}`, R`\{ x \in \mathbb{R} \mid x > 0 \}`],
      [R`\alpha+\beta=\gamma`, R`\alpha + \beta = \gamma`],
      [R`\begin{pmatrix}1&2\\3&4\end{pmatrix}`, R`\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}`],
      [R`\frac{d}{dt}x(t)`, R`\frac{\dd}{\dd t} x(t)`],
      [R`\lim_{x\to0}\frac{\sin x}{x}=1`, R`\lim_{ x \to 0 } \frac{\sin x}{x} = 1`],
      [R`\sum_{i=1}^n i^2`, R`\sum_{i=1}^{n} i^{2}`],
      // long problems typed tersely by hand
      [R`P(A|B)=\frac{P(B|A)P(A)}{P(B|A)P(A)+P(B|A^c)P(A^c)}`, tex('l-bayes')],
      [R`\begin{aligned}ax^2+bx+c&=0\\x^2+\frac ba x&=-\frac ca\\\left(x+\frac{b}{2a}\right)^2&=\frac{b^2-4ac}{4a^2}\end{aligned}`, tex('l-complete')],
      [R`\begin{aligned}\int_0^1 xe^x\,dx&=[xe^x]_0^1-\int_0^1e^x\,dx\\&=e-(e-1)\\&=1\end{aligned}`, tex('l-parts')],
      [R`\sum_{k=1}^n k=\frac{n(n+1)}2,\sum_{k=1}^n k^2=\frac{n(n+1)(2n+1)}6`, tex('l-sums')],
      [R`(\int_{-\infty}^\infty e^{-x^2}dx)^2=\int_0^{2\pi}\int_0^\infty e^{-r^2}r\,dr\,d\theta=\pi`, tex('l-gauss2')],
      [R`\vec a\cdot\vec b=\|\vec a\|\|\vec b\|\cos\theta=a_1b_1+a_2b_2+a_3b_3`, tex('l-dot')],
      [R`\begin{vmatrix}a&b&c\\d&e&f\\g&h&i\end{vmatrix}=a(ei-fh)-b(di-fg)+c(dh-eg)`, tex('l-det3')],
      [R`\forall\epsilon>0,\exists\delta>0:0<|x-a|<\delta\implies|f(x)-L|<\epsilon`, tex('l-epsdelta')],
      [R`L=\int_a^b\sqrt{1+\left(\frac{dy}{dx}\right)^2}\,dx`, tex('l-arclen')],
    ];
    accept.forEach(([a, b], i) => expect('accept ' + i + ' ' + a, eq(a, b), true));
    const reject = [
      [R`\frac{b}{a}`, R`\frac{a}{b}`],
      [R`x^{2} + y^{2} = r`, R`x^{2} + y^{2} = r^{2}`],
      [R`\int_{0}^{1} x^{2} \, \dd x = \frac{1}{2}`, R`\int_{0}^{1} x^{2} \, \dd x = \frac{1}{3}`],
      [R`\sqrt{x^2+1`, R`\sqrt{ x^{2} + 1 }`],
      [R`\alpha + \beta = \delta`, R`\alpha + \beta = \gamma`],
      [R`x_{1} + x_{2}`, R`x^{1} + x^{2}`],
      // long problems with one small slip
      [R`P(A|B)=\frac{P(B|A)P(A)}{P(B|A)P(A)+P(B|A^c)P(A)}`, tex('l-bayes')],
      [R`\begin{aligned}ax^2+bx+c&=0\\x^2+\frac ba x&=\frac ca\\\left(x+\frac{b}{2a}\right)^2&=\frac{b^2-4ac}{4a^2}\end{aligned}`, tex('l-complete')],
      [R`\begin{vmatrix}a&b&c\\d&e&f\\g&h&i\end{vmatrix}=a(ei-fh)-b(di-fg)+c(dh-ge)`, tex('l-det3')],
      [R`\begin{aligned}\int_0^1 xe^x\,dx&=[xe^x]_0^1-\int_0^1e^x\,dx\\&=e-(e-1)\end{aligned}`, tex('l-parts')],
      [R`\left( \sum_{i=1}^{n} a_{i} b_{i} \right)^{2} \leq \left( \sum_{i=1}^{n} a_{i}^{2} \right) \left( \sum_{i=1}^{n} b_{i} \right)`, tex('l-cs')],
    ];
    reject.forEach(([a, b], i) => expect('reject ' + i + ' ' + a, eq(a, b), false));
    out.textContent = 'CHECK pass=' + pass + ' fail=' + fail + '\n' + lines.join('\n');
  }
  run();
})();
