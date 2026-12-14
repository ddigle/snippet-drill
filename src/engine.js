/*
 * Latex Suite 1.14.6 snippet behaviour, re-implemented for a practice page.
 * Context: the text box is the inside of a display-math block ($$ ... $$).
 * Ported from the plugin's default snippets and keymaps; the user's local
 * change (d x -> \dd x in int/dint/oinf/infi/ddt) is included.
 */
const LS = (function () {
  'use strict';

  const PRE = '$$\n';
  const POST = '\n$$';

  const VARS = {
    '${GREEK}': '(?:alpha|beta|gamma|Gamma|delta|Delta|epsilon|varepsilon|zeta|eta|theta|vartheta|Theta|iota|kappa|lambda|Lambda|mu|nu|xi|Xi|omicron|pi|Pi|rho|varrho|sigma|Sigma|tau|upsilon|Upsilon|phi|varphi|Phi|chi|psi|Psi|omega|Omega)',
    '${SYMBOL}': '(?:parallel|perp|partial|nabla|hbar|ell|infty|oplus|ominus|otimes|oslash|square|star|dagger|vee|wedge|subseteq|subset|supseteq|supset|emptyset|exists|nexists|forall|implies|impliedby|iff|setminus|neg|lor|land|bigcup|bigcap|cdot|times|simeq|approx)',
    '${MORE_SYMBOLS}': '(?:leq|geq|neq|gg|ll|equiv|sim|propto|rightarrow|leftarrow|Rightarrow|Leftarrow|leftrightarrow|to|top|mapsto|cap|cup|in|sum|prod|exp|ln|log|det|dots|vdots|ddots|pm|mp|int|iint|iiint|oint)',
    '${ACCENT}': '(?:dot|ddot|hat|bar|tilde|vec|underline|overline|mathbf|mathcal|mathrm|mathbb)',
  };
  const subVars = (s) => s.replace(/\$\{(GREEK|SYMBOL|MORE_SYMBOLS|ACCENT)\}/g, (m) => VARS[m]);

  const ALL_MACROS = (typeof LS_ALL_MACROS !== 'undefined') ? LS_ALL_MACROS : [];
  const macroPrefix = (s) => ALL_MACROS.some((name) => name.startsWith(s));

  // ---------------------------------------------------------------- snippets
  // Same order and text as the plugin's default snippet file (math snippets).
  const DEFS = [
    {trigger: /([^\\\w])beg/, replacement: "[[0]]\\begin{$0}\n$1\n\\end{$0}", options: "MA"},
    {trigger: /([^\\\w])beg/, replacement: "[[0]]\\begin{$0} $1 \\end{$0}", options: "nA"},

    {trigger: "@a", replacement: "\\alpha", options: "mA"},
    {trigger: "@b", replacement: "\\beta", options: "mA"},
    {trigger: "@g", replacement: "\\gamma", options: "mA"},
    {trigger: "@G", replacement: "\\Gamma", options: "mA"},
    {trigger: "@d", replacement: "\\delta", options: "mA"},
    {trigger: "@D", replacement: "\\Delta", options: "mA"},
    {trigger: "@e", replacement: "\\epsilon", options: "mA"},
    {trigger: ":e", replacement: "\\varepsilon", options: "mA"},
    {trigger: "@z", replacement: "\\zeta", options: "mA"},
    {trigger: "@t", replacement: "\\theta", options: "mA"},
    {trigger: "@T", replacement: "\\Theta", options: "mA"},
    {trigger: ":t", replacement: "\\vartheta", options: "mA"},
    {trigger: "@i", replacement: "\\iota", options: "mA"},
    {trigger: "@k", replacement: "\\kappa", options: "mA"},
    {trigger: "@l", replacement: "\\lambda", options: "mA"},
    {trigger: "@L", replacement: "\\Lambda", options: "mA"},
    {trigger: "@s", replacement: "\\sigma", options: "mA"},
    {trigger: "@S", replacement: "\\Sigma", options: "mA"},
    {trigger: "@u", replacement: "\\upsilon", options: "mA"},
    {trigger: "@U", replacement: "\\Upsilon", options: "mA"},
    {trigger: "@o", replacement: "\\omega", options: "mA"},
    {trigger: "@O", replacement: "\\Omega", options: "mA"},
    {trigger: "ome", replacement: "\\omega", options: "mA"},
    {trigger: "Ome", replacement: "\\Omega", options: "mA"},

    {trigger: /\n\s*\"/, replacement: "\n\\text{$0 } $1", options: "mrA"},
    {trigger: "text", replacement: "\\text{$0}$1", options: "mA", priority: -1},
    {trigger: "\"", replacement: "\\text{$0}$1", options: "mA", priority: -1},

    {trigger: "sr", replacement: "^{2}", options: "mA"},
    {trigger: "cb", replacement: "^{3}", options: "mA"},
    {trigger: "rd", replacement: "^{$0}$1", options: "mA"},
    {trigger: "_", replacement: "_{$0}$1", options: "mA"},
    {trigger: "sts", replacement: "_\\text{$0}", options: "mA"},
    {trigger: "sq", replacement: "\\sqrt{ $0 }$1", options: "mA"},
    {trigger: /(\d)rt/, replacement: "\\sqrt[[[0]]]{ $0 }$1", options: "mA"},
    {trigger: "//", replacement: "\\frac{$0}{$1}$2", options: "mA"},
    {trigger: /\bee/, replacement: "e^{ $0 }$1", options: "mA"},
    {trigger: "invs", replacement: "^{-1}", options: "mA"},

    {trigger: /([^\\])(exp|log|ln)/, replacement: "[[0]]\\[[1]]", options: "rmA"},
    {trigger: "conj", replacement: "^{*}", options: "mA"},
    {trigger: "Re", replacement: "\\mathrm{Re}", options: "mA"},
    {trigger: "Im", replacement: "\\mathrm{Im}", options: "mA"},
    {trigger: "bf", replacement: "\\mathbf{$0}", options: "mA"},
    {trigger: "rm", replacement: "\\mathrm{$0}$1", options: "mA"},

    {trigger: /([^\\])(det)/, replacement: "[[0]]\\[[1]]", options: "rmA"},
    {trigger: "trace", replacement: "\\mathrm{Tr}", options: "mA"},

    {trigger: "([a-zA-Z])hat", replacement: "\\hat{[[0]]}", options: "rmA"},
    {trigger: "([a-zA-Z])bar", replacement: "\\bar{[[0]]}", options: "rmA"},
    {trigger: "([a-zA-Z])dot", replacement: "\\dot{[[0]]}", options: "rmA", priority: -1},
    {trigger: "([a-zA-Z])ddot", replacement: "\\ddot{[[0]]}", options: "rmA", priority: 1},
    {trigger: "([a-zA-Z])tilde", replacement: "\\tilde{[[0]]}", options: "rmA"},
    {trigger: "([a-zA-Z])und", replacement: "\\underline{[[0]]}", options: "rmA"},
    {trigger: "([a-zA-Z])vec", replacement: "\\vec{[[0]]}", options: "rmA"},
    {trigger: "([a-zA-Z]),\\.", replacement: "\\mathbf{[[0]]}", options: "rmA"},
    {trigger: "([a-zA-Z])\\.,", replacement: "\\mathbf{[[0]]}", options: "rmA"},
    {trigger: "\\\\(${GREEK}),\\.", replacement: "\\boldsymbol{\\[[0]]}", options: "rmA"},
    {trigger: "\\\\(${GREEK})\\.,", replacement: "\\boldsymbol{\\[[0]]}", options: "rmA"},

    {trigger: "hat", replacement: "\\hat{$0}$1", options: "mA"},
    {trigger: "bar", replacement: "\\bar{$0}$1", options: "mA"},
    {trigger: "dot", replacement: "\\dot{$0}$1", options: "mA", priority: -1},
    {trigger: "ddot", replacement: "\\ddot{$0}$1", options: "mA"},
    {trigger: "cdot", replacement: "\\cdot", options: "mA"},
    {trigger: "tilde", replacement: "\\tilde{$0}$1", options: "mA"},
    {trigger: "und", replacement: "\\underline{$0}$1", options: "mA"},
    {trigger: "vec", replacement: "\\vec{$0}$1", options: "mA"},
    {trigger: "pmod", replacement: "\\pmod{${0:n}}$1", options: "mA"},

    {
      trigger: /(\\?)([A-Za-z]+)(\d)/,
      replacement: (match) => {
        const isMacro = match[1] === "\\";
        const digit = match[3];
        if (!isMacro) return `${match[2]}_{${digit}}`;
        const greekPattern = new RegExp("^(?:" + VARS["${GREEK}"] + ")$");
        const name = match[2];
        return greekPattern.test(name) ? `\\${name}_{${digit}}` : `\\${name} ${digit}`;
      },
      options: "rmA", priority: -1,
    },
    {trigger: "(\\\\${GREEK}|[A-Za-z])_{(\\d+)}(\\d)", replacement: "[[0]]_{[[1]][[2]]}", options: "rmA", priority: -1},
    {trigger: "\\\\(${ACCENT})\\{(\\\\${GREEK}|[A-Za-z])\\}(?:_\\{(\\d+)\\})?(\\d)", replacement: "\\[[0]]{[[1]]}_{[[2]][[3]]}", options: "rmA", priority: -1},
    {trigger: "\\\\(${ACCENT})\\{\\\\(${ACCENT})\\{(\\\\${GREEK}|[A-Za-z])\\}\\}(?:_\\{(\\d+)\\})?(\\d)", replacement: "\\[[0]]{\\[[1]]{[[2]]}}_{[[3]][[4]]}", options: "rmA", priority: -1},

    {trigger: "xnn", replacement: "x_{n}", options: "mA"},
    {trigger: "\\xii", replacement: "x_{i}", options: "mA", priority: 1},
    {trigger: "xjj", replacement: "x_{j}", options: "mA"},
    {trigger: "xp1", replacement: "x_{n+1}", options: "mA"},
    {trigger: "ynn", replacement: "y_{n}", options: "mA"},
    {trigger: "yii", replacement: "y_{i}", options: "mA"},
    {trigger: "yjj", replacement: "y_{j}", options: "mA"},

    {trigger: "ooo", replacement: "\\infty", options: "mA"},
    {trigger: "sum", replacement: "\\sum", options: "mA"},
    {trigger: "prod", replacement: "\\prod", options: "mA"},
    {trigger: "\\sum", replacement: "\\sum_{${0:i}=${1:1}}^{${2:N}} $3", options: "m"},
    {trigger: "\\prod", replacement: "\\prod_{${0:i}=${1:1}}^{${2:N}} $3", options: "m"},
    {trigger: "lim", replacement: "\\lim_{ ${0:n} \\to ${1:\\infty} } $2", options: "mA"},
    {trigger: "+-", replacement: "\\pm", options: "mA"},
    {trigger: "-+", replacement: "\\mp", options: "mA"},
    {trigger: "...", replacement: "\\dots", options: "mA"},
    {trigger: "nabl", replacement: "\\nabla", options: "mA"},
    {trigger: "xx", replacement: "\\times", options: "mA"},
    {trigger: "**", replacement: "\\cdot", options: "mA"},
    {trigger: "para", replacement: "\\parallel", options: "mA"},
    {trigger: "deg", replacement: "\\degree", options: "mA"},

    {trigger: "===", replacement: "\\equiv", options: "mA"},
    {trigger: "!=", replacement: "\\neq", options: "mA"},
    {trigger: ">=", replacement: "\\geq", options: "mA"},
    {trigger: "<=", replacement: "\\leq", options: "mA"},
    {trigger: ">>", replacement: "\\gg", options: "mA"},
    {trigger: "<<", replacement: "\\ll", options: "mA"},
    {trigger: "simm", replacement: "\\sim", options: "mA"},
    {trigger: "sim=", replacement: "\\simeq", options: "mA"},
    {trigger: "prop", replacement: "\\propto", options: "mA"},

    {trigger: "<->", replacement: "\\leftrightarrow ", options: "mA"},
    {trigger: "->", replacement: "\\to", options: "mA"},
    {trigger: "!>", replacement: "\\mapsto", options: "mA"},
    {trigger: "=>", replacement: "\\implies", options: "mA"},
    {trigger: "=<", replacement: "\\impliedby", options: "mA"},

    {trigger: "and", replacement: "\\cap", options: "wmA"},
    {trigger: "orr", replacement: "\\cup", options: "mA"},
    {trigger: "inn", replacement: "\\in", options: "mA"},
    {trigger: "notin", replacement: "\\not\\in", options: "mA"},
    {trigger: "\\\\\\", replacement: "\\setminus", options: "mA"},
    {trigger: "sub=", replacement: "\\subseteq", options: "mA"},
    {trigger: "sup=", replacement: "\\supseteq", options: "mA"},
    {trigger: "eset", replacement: "\\emptyset", options: "mA"},
    {trigger: "set", replacement: "\\{ $0 \\}$1", options: "wmA"},
    {trigger: /(n?)e\\xi sts/, replacement: "\\[[0]]exists", options: "mA", priority: 1},

    {trigger: "LL", replacement: "\\mathcal{L}", options: "mA"},
    {trigger: "HH", replacement: "\\mathcal{H}", options: "mA"},
    {trigger: "CC", replacement: "\\mathbb{C}", options: "mA"},
    {trigger: "RR", replacement: "\\mathbb{R}", options: "mA"},
    {trigger: "ZZ", replacement: "\\mathbb{Z}", options: "mA"},
    {trigger: "NN", replacement: "\\mathbb{N}", options: "mA"},
    {trigger: "QQ", replacement: "\\mathbb{Q}", options: "mA"},

    {trigger: "([^\\\\])(${GREEK})", replacement: "[[0]]\\[[1]]", options: "rmA"},
    {trigger: "([^\\\\])(${SYMBOL})", replacement: "[[0]]\\[[1]]", options: "rmA"},

    {trigger: "\\\\(${GREEK}|${SYMBOL}) sr", replacement: "\\[[0]]^{2}", options: "rmA"},
    {trigger: "\\\\(${GREEK}|${SYMBOL}) cb", replacement: "\\[[0]]^{3}", options: "rmA"},
    {trigger: "\\\\(${GREEK}|${SYMBOL}) rd", replacement: "\\[[0]]^{$0}$1", options: "rmA"},
    {trigger: "\\\\(${GREEK}) hat", replacement: "\\hat{\\[[0]]}", options: "rmA"},
    {trigger: "\\\\(${GREEK}) dot", replacement: "\\dot{\\[[0]]}", options: "rmA"},
    {trigger: "\\\\(${GREEK}) bar", replacement: "\\bar{\\[[0]]}", options: "rmA"},
    {trigger: "\\\\(${GREEK}) vec", replacement: "\\vec{\\[[0]]}", options: "rmA"},
    {trigger: "\\\\(${GREEK}) tilde", replacement: "\\tilde{\\[[0]]}", options: "rmA"},
    {trigger: "\\\\(${GREEK}) und", replacement: "\\underline{\\[[0]]}", options: "rmA"},

    {trigger: "par", replacement: "\\frac{ \\partial ${0:y} }{ \\partial ${1:x} } $2", options: "m"},
    {trigger: /par([0-9])/, replacement: "\\frac{ \\partial^{[[0]]} ${0:y} }{ \\partial ${1:x}^{[[0]]} } $2", options: "mA"},
    {trigger: /parn/, replacement: "\\frac{ \\partial^{${0:n}} ${1:y} }{ \\partial ${2:x}^{${0:n}} } $2", options: "mA"},
    {trigger: /pa([A-Za-z])([A-Za-z])/, replacement: "\\frac{ \\partial [[0]] }{ \\partial [[1]] } ", options: "rm"},
    // local change: \dd instead of d
    {trigger: "ddt", replacement: "\\frac{\\dd}{\\dd t} ", options: "mA"},

    {trigger: /([^\\])int/, replacement: "[[0]]\\int", options: "mA", priority: -1},
    {trigger: "\\int", replacement: "\\int $0 \\, \\dd ${1:x} $2", options: "m"},
    {trigger: "dint", replacement: "\\int_{${0:0}}^{${1:1}} $2 \\, \\dd ${3:x} $4", options: "mA"},
    {trigger: "oint", replacement: "\\oint", options: "mA"},
    {trigger: "iint", replacement: "\\iint", options: "mA"},
    {trigger: "iiint", replacement: "\\iiint", options: "mA"},
    {trigger: "oinf", replacement: "\\int_{0}^{\\infty} $0 \\, \\dd ${1:x} $2", options: "mA"},
    {trigger: "infi", replacement: "\\int_{-\\infty}^{\\infty} $0 \\, \\dd ${1:x} $2", options: "mA"},

    {trigger: /([^\\])(arcsin|sin|arccos|cos|arctan|tan|csc|sec|cot)/, replacement: "[[0]]\\[[1]]", options: "rmA"},
    {trigger: /(arccsc|arcsec|arccot)/, replacement: "\\operatorname{[[0]]}$0", options: "mA", priority: 1},

    {trigger: "U", replacement: "\\underbrace{ ${VISUAL} }_{ $0 }", options: "mv"},
    {trigger: "O", replacement: "\\overbrace{ ${VISUAL} }^{ $0 }", options: "mv"},
    {trigger: "B", replacement: "\\underset{ $0 }{ ${VISUAL} }", options: "mv"},
    {trigger: "C", replacement: "\\cancel{ ${VISUAL} }", options: "mv"},
    {trigger: "K", replacement: "\\cancelto{ $0 }{ ${VISUAL} }", options: "mv"},
    {trigger: "S", replacement: "\\sqrt{ ${VISUAL} }", options: "mv"},

    {trigger: "kbt", replacement: "k_{B}T", options: "mA"},
    {trigger: "msun", replacement: "M_{\\odot}", options: "mA"},
    {trigger: "dag", replacement: "^{\\dagger}", options: "mA"},
    {trigger: "o+", replacement: "\\oplus ", options: "mA"},
    {trigger: "ox", replacement: "\\otimes ", options: "wmA"},
    {trigger: "bra", replacement: "\\bra{$0} $1", options: "mA"},
    {trigger: "ket", replacement: "\\ket{$0} $1", options: "mA"},
    {trigger: "brk", replacement: "\\braket{ $0 | $1 } $2", options: "mA"},
    {trigger: "outer", replacement: "\\ket{${0:\\psi}} \\bra{${0:\\psi}} $1", options: "mA"},
    {trigger: "pu", replacement: "\\pu{ $0 }", options: "mA"},
    {trigger: "cee", replacement: "\\ce{ $0 }", options: "mA"},
    {trigger: "he4", replacement: "{}^{4}_{2}He ", options: "mA"},
    {trigger: "he3", replacement: "{}^{3}_{2}He ", options: "mA"},
    {trigger: "iso", replacement: "{}^{${0:4}}_{${1:2}}${2:He}", options: "mA"},

    {trigger: /([pbBvV]mat)/, replacement: "\\begin{[[0]]rix}\n$0\n\\end{[[0]]rix}", options: "rMA"},
    {trigger: /(matrix|cases|array)/, replacement: "\\begin{[[0]]}\n$0\n\\end{[[0]]}", options: "rMA"},
    {trigger: /([pbBvV]mat)/, replacement: "\\begin{[[0]]rix}$0\\end{[[0]]rix}", options: "rnA"},
    {trigger: /(matrix|cases|align|array)/, replacement: "\\begin{[[0]]}$0\\end{[[0]]}", options: "rnA"},
    {trigger: "align", replacement: "\\begin{aligned}\n$0\n\\end{aligned}", options: "rMA"},
    {trigger: "align", replacement: "\\begin{aligned}$0\\end{aligned}", options: "nA"},

    {trigger: "avg", replacement: "\\langle $0 \\rangle $1", options: "mA"},
    {trigger: "norm", replacement: "\\lvert $0 \\rvert $1", options: "mA", priority: 1},
    {trigger: "Norm", replacement: "\\lVert $0 \\rVert $1", options: "mA", priority: 1},
    {trigger: "ceil", replacement: "\\lceil $0 \\rceil $1", options: "mA"},
    {trigger: "floor", replacement: "\\lfloor $0 \\rfloor $1", options: "mA"},
    {trigger: "mod", replacement: "|$0|$1", options: "mA"},
    {trigger: "(", replacement: "(${VISUAL})", options: "mv"},
    {trigger: "[", replacement: "[${VISUAL}]", options: "mv"},
    {trigger: "{", replacement: "{${VISUAL}}", options: "mv"},
    {trigger: "(", replacement: "($0)$1", options: "mA"},
    {trigger: "{", replacement: "{$0}$1", options: "mA"},
    {trigger: "[", replacement: "[$0]$1", options: "mA"},
    {trigger: "lr(", replacement: "\\left( $0 \\right) $1", options: "mA"},
    {trigger: "lr{", replacement: "\\left\\{ $0 \\right\\} $1", options: "mA"},
    {trigger: "lr[", replacement: "\\left[ $0 \\right] $1", options: "mA"},
    {trigger: "lr|", replacement: "\\left| $0 \\right| $1", options: "mA"},
    {trigger: "lra", replacement: "\\left< $0 \\right> $1", options: "mA"},

    {
      trigger: /\\[A-Za-z]{2,}/,
      replacement: (match) => (macroPrefix(match[0]) ? match[0] : false),
      options: "mAU", priority: 3,
    },
    {
      trigger: /\\[A-Za-z]{2,}/,
      replacement: (match) => {
        const s = match[0];
        if (macroPrefix(s)) return false;
        const t = s.slice(1);
        return "\\" + t.slice(0, -1) + " " + t.slice(-1);
      },
      options: "mA", priority: 3,
    },

    {trigger: "tayl", replacement: "${0:f}(${1:x} + ${2:h}) = ${0:f}(${1:x}) + ${0:f}'(${1:x})${2:h} + ${0:f}''(${1:x}) \\frac{${2:h}^{2}}{2!} + \\dots$3", options: "mA"},
    {
      trigger: /iden(\d)/,
      replacement: (match) => {
        const n = +match[1];
        const rows = [];
        for (let j = 0; j < n; j++) {
          const row = [];
          for (let i = 0; i < n; i++) row.push(i === j ? 1 : 0);
          rows.push(row.join(" & "));
        }
        return `\\begin{pmatrix}\n${rows.join(" \\\\\n")}\n\\end{pmatrix}`;
      },
      options: "mA",
    },
  ];

  // ------------------------------------------------------------ compilation
  function compile(def, order) {
    const opts = def.options || '';
    const s = {
      def, order, opts,
      priority: def.priority || 0,
      auto: opts.includes('A'),
      wordB: opts.includes('w'),
      math: opts.includes('m') || opts.includes('M'), // we are always in block math
      replacement: def.replacement,
      type: 'string', trigger: null, re: null, triggerKey: '',
    };
    const isVisual = opts.includes('v') ||
      (typeof def.replacement === 'string' && def.replacement.includes('${VISUAL}') && typeof def.trigger === 'string' && def.trigger.length <= 1);
    if (isVisual) {
      s.type = 'visual'; s.auto = false; s.triggerKey = def.trigger; s.trigger = ''; s.sortLen = 0;
    } else if (opts.includes('r') || def.trigger instanceof RegExp) {
      s.type = 'regex';
      const src = subVars(def.trigger instanceof RegExp ? def.trigger.source : def.trigger);
      s.re = new RegExp('(?:' + src + ')$', def.trigger instanceof RegExp ? def.trigger.flags : '');
      s.sortLen = s.re.source.length;
    } else {
      s.type = 'string'; s.trigger = subVars(def.trigger); s.sortLen = s.trigger.length;
    }
    return s;
  }

  const SNIPPETS = DEFS.map(compile)
    .map((s, i) => [s.priority, s.sortLen, i, s])
    .sort((a, b) => (b[0] - a[0]) || (b[1] - a[1]) || (a[2] - b[2]))
    .map((x) => x[3]);
  const AUTO_LIST = SNIPPETS.filter((s) => s.auto && s.type !== 'visual');
  const TAB_LIST = SNIPPETS.filter((s) => !s.auto && s.type !== 'visual' && !s.triggerKey);
  const VISUAL_BY_KEY = {};
  for (const s of SNIPPETS) if (s.type === 'visual') (VISUAL_BY_KEY[s.triggerKey] = VISUAL_BY_KEY[s.triggerKey] || []).push(s);

  // replacement text -> {insert, tabstops}
  function parseTabstops(rep) {
    let insert = '';
    const tabstops = [];
    const re = /\$\{(\d+):((?:[^{}]|\{[^{}]*\})*)\}|\$(\d+)/g;
    let last = 0, m;
    while ((m = re.exec(rep))) {
      insert += rep.slice(last, m.index);
      const index = +(m[1] !== undefined ? m[1] : m[3]);
      const text = m[2] !== undefined ? m[2] : '';
      tabstops.push({from: insert.length, to: insert.length + text.length, index});
      insert += text;
      last = re.lastIndex;
    }
    insert += rep.slice(last);
    return {insert, tabstops};
  }

  function processSnippet(s, eff, selText) {
    let pos, captures, fnArg;
    if (s.type === 'visual') {
      if (!selText) return null;
      pos = null; captures = []; fnArg = selText;
    } else {
      if (selText) return null;
      if (s.type === 'string') {
        if (!eff.endsWith(s.trigger)) return null;
        pos = eff.length - s.trigger.length; captures = [s.trigger]; fnArg = s.trigger;
      } else {
        const m = s.re.exec(eff);
        if (!m) return null;
        pos = m.index; captures = m.slice(1); fnArg = m;
      }
    }
    let rep = s.replacement;
    if (typeof rep === 'function') {
      rep = rep(fnArg);
      if (rep === false || rep === null || rep === undefined) return null;
    }
    rep = rep.replace(/\[\[(\d+)\]\]/g, (_, n) => (captures[+n] !== undefined ? captures[+n] : ''));
    if (s.type === 'visual') rep = rep.split('${VISUAL}').join(selText);
    const built = parseTabstops(rep);
    if (s.type === 'visual' && built.tabstops.length === 0) {
      built.tabstops = [{from: 0, to: built.insert.length, index: 0}];
    }
    return {pos, built};
  }

  // -------------------------------------------------------------- helpers
  const WORD_DELIMS = "., +-\n\t:;!?\\/{}[]()=~$'\"|`<>*^%#@&";
  const ENLARGE_TRIGGERS = ['sum', 'int', 'frac', 'prod', 'bigcup', 'bigcap'];
  const BREAK_CHARS = ' $([{\n' + '+-=\t&<>';
  const GREEK_SPACE = new RegExp('(' + 'alpha|beta|gamma|Gamma|delta|Delta|epsilon|varepsilon|zeta|eta|theta|Theta|iota|kappa|lambda|Lambda|mu|nu|omicron|xi|Xi|pi|Pi|rho|sigma|Sigma|tau|upsilon|Upsilon|varphi|phi|Phi|chi|psi|Psi|omega|Omega' + ') ([^ ])', 'g');
  const MATRIX_ENVS = ['pmatrix', 'cases', 'align', 'gather', 'bmatrix', 'Bmatrix', 'vmatrix', 'Vmatrix', 'array', 'matrix', 'aligned'];
  const TEXT_MACROS = ['text', 'textrm', 'textup', 'textit', 'textbf', 'textsf', 'texttt', 'textnormal', 'mbox', 'hbox'];
  const LEFTS = new Set(['\\left', '\\bigl', '\\Bigl', '\\biggl', '\\Biggl']);
  const RIGHTS = new Set(['\\right', '\\bigr', '\\Bigr', '\\biggr', '\\Biggr']);
  const BIG_CMDS = new Set(['\\big', '\\Big', '\\bigg', '\\Bigg', '\\bigl', '\\Bigl', '\\biggl', '\\Biggl', '\\bigr', '\\Bigr', '\\biggr', '\\Biggr', '\\left', '\\right']);
  const DELIMS = new Set(['(', ')', '[', ']', '\\lbrack', '\\rbrack', '\\{', '\\}', '\\lbrace', '\\rbrace', '<', '>', '\\langle', '\\rangle', '\\lt', '\\gt', '|', '\\vert', '\\lvert', '\\rvert', '\\|', '\\Vert', '\\lVert', '\\rVert', '\\lfloor', '\\rfloor', '\\lceil', '\\rceil', '\\ulcorner', '\\urcorner', '/', '\\\\', '\\backslash', '\\uparrow', '\\downarrow', '\\Uparrow', '\\Downarrow', '.']);
  const CLOSERS = new Set([')', ']', '\\rbrack', '\\}', '\\rbrace', '\\rangle', '\\rvert', '\\rVert', '\\rfloor', '\\rceil', '\\urcorner', '}']);
  const PAIRS = {'(': ')', '[': ']', '{': '}', '\\lbrack': '\\rbrack', '\\lbrace': '\\rbrace', '\\langle': '\\rangle', '\\lvert': '\\rvert', '\\lVert': '\\rVert', '\\lfloor': '\\rfloor', '\\lceil': '\\rceil', '\\ulcorner': '\\urcorner'};
  const PAIR_CLOSERS = new Set(Object.values(PAIRS).filter((c) => CLOSERS.has(c)));
  const PAIR_OPENERS = new Set(Object.keys(PAIRS).filter((o) => PAIR_CLOSERS.has(PAIRS[o])));
  const OPEN_OF = {')': '(', ']': '[', '}': '{'};

  function tokenize(text) {
    const out = [];
    for (let n = 0; n < text.length;) {
      const ch = text[n];
      if (/\s/.test(ch)) { n++; continue; }
      let end;
      if (ch === '%') { end = n + 1; while (end < text.length && text[end] !== '\n') end++; }
      else if (ch === '\\') {
        end = n + 1;
        if (end < text.length && /[A-Za-z]/.test(text[end])) { do end++; while (end < text.length && /[A-Za-z]/.test(text[end])); }
        else end++;
      } else end = n + 1;
      out.push({start: n, end, text: text.slice(n, end)});
      n = end;
    }
    return out;
  }

  function matchBackward(text, pos, open, close) {
    let depth = 0;
    for (let k = pos; k >= 0; k--) {
      if (text[k] === close) depth++;
      else if (text[k] === open) { depth--; if (depth === 0) return k; }
    }
    return null;
  }
  function matchForward(text, pos, open, close) {
    let depth = 0;
    for (let k = pos; k < text.length; k++) {
      if (text[k] === open) depth++;
      else if (text[k] === close) { depth--; if (depth === 0) return k; }
    }
    return null;
  }

  // CodeMirror-style position mapping through one change.
  function mapThrough(pos, assoc, c) {
    const len = c.insert.length;
    if (pos < c.from) return pos;
    if (pos > c.to) return pos + len - (c.to - c.from);
    if (c.from === c.to) return assoc < 0 ? pos : pos + len;
    if (pos === c.to) return c.from + len;
    if (pos === c.from) return c.from;
    return assoc < 0 ? c.from : c.from + len;
  }

  function charCat(ch) {
    if (/\s/.test(ch)) return 'space';
    if (/[\p{L}\p{N}_]/u.test(ch)) return 'word';
    return 'other';
  }

  // ---------------------------------------------------------------- engine
  class Engine {
    constructor(opts) {
      this.enabled = !(opts && opts.enabled === false);
      this.reset('');
    }

    reset(text) {
      this.doc = PRE + (text || '') + POST;
      this.from = this.to = this.doc.length - POST.length;
      this.groups = [];
      this.index = 0;
      this.undoStack = [];
      this.redoStack = [];
      this.lastPlain = null;
    }

    get text() { return this.doc.slice(PRE.length, this.doc.length - POST.length); }
    get selStart() { return this.from - PRE.length; }
    get selEnd() { return this.to - PRE.length; }
    userStart() { return PRE.length; }
    userEnd() { return this.doc.length - POST.length; }
    innerStart() { return 2; }
    innerEnd() { return this.doc.length - 2; }

    // visible placeholder ranges (Latex Suite hides the current and embedded groups)
    placeholders() {
      const out = [];
      this.groups.forEach((g, i) => {
        if (i === this.index || g.embed) return;
        for (const r of g.ranges) out.push({from: r.from - PRE.length, to: r.to - PRE.length});
      });
      return out;
    }
    pendingStops() {
      let n = 0;
      for (let i = this.index + 1; i < this.groups.length; i++) if (!this.groups[i].embed) n++;
      return n;
    }

    // ------------------------------------------------ state, undo
    snap() {
      return {
        doc: this.doc, from: this.from, to: this.to, index: this.index,
        groups: this.groups.map((g) => ({embed: g.embed, ranges: g.ranges.map((r) => ({from: r.from, to: r.to}))})),
      };
    }
    restore(s) {
      this.doc = s.doc; this.from = s.from; this.to = s.to; this.index = s.index;
      this.groups = s.groups.map((g) => ({embed: g.embed, ranges: g.ranges.map((r) => ({from: r.from, to: r.to}))}));
    }
    pushUndo(s) { this.undoStack.push(s); if (this.undoStack.length > 300) this.undoStack.shift(); this.redoStack = []; this.lastPlain = null; }
    undo() {
      const s = this.undoStack.pop();
      if (!s) return false;
      this.redoStack.push(this.snap()); this.restore(s); this.lastPlain = null; return true;
    }
    redo() {
      const s = this.redoStack.pop();
      if (!s) return false;
      this.undoStack.push(this.snap()); this.restore(s); this.lastPlain = null; return true;
    }

    // ------------------------------------------------ transactions
    apply(changes, sel) {
      changes = changes.filter((c) => !(c.from === c.to && c.insert === '')).sort((a, b) => b.from - a.from);
      let doc = this.doc;
      for (const c of changes) doc = doc.slice(0, c.from) + c.insert + doc.slice(c.to);
      const map = (pos, assoc) => { for (const c of changes) pos = mapThrough(pos, assoc, c); return pos; };
      this.doc = doc;
      for (const g of this.groups) for (const r of g.ranges) {
        r.from = map(r.from, -1); r.to = map(r.to, 1);
        if (r.to < r.from) r.to = r.from;
      }
      if (sel) { this.from = sel[0]; this.to = sel[1]; }
      else { this.from = map(this.from, 1); this.to = map(this.to, 1); }
      this.clampSel();
    }
    clampSel() {
      const a = this.userStart(), b = this.userEnd();
      this.from = Math.min(Math.max(this.from, a), b);
      this.to = Math.min(Math.max(this.to, a), b);
      if (this.to < this.from) { const t = this.from; this.from = this.to; this.to = t; }
    }
    groupContains(g, from, to) { return g.ranges.some((r) => r.from <= from && r.to >= to); }
    recompute() {
      const n = this.groups;
      let i = n.findIndex((g) => this.groupContains(g, this.from, this.to));
      if (i < 0) i = n.length;
      if (n.length <= 1 || i >= n.length - 1) { this.groups = []; this.index = 0; }
      else this.index = i;
    }
    setSel(from, to) { this.from = from; this.to = to === undefined ? from : to; this.clampSel(); this.recompute(); }

    // mirrored tabstops (e.g. \begin{$0} ... \end{$0}) follow the first copy
    mirror() {
      const g = this.groups[this.index];
      if (!g || g.ranges.length < 2) return;
      const r0 = g.ranges[0];
      if (!(r0.from <= this.from && r0.to >= this.to)) return;
      const text = this.doc.slice(r0.from, r0.to);
      const changes = g.ranges.slice(1).filter((r) => this.doc.slice(r.from, r.to) !== text)
        .map((r) => ({from: r.from, to: r.to, insert: text}));
      if (changes.length) this.apply(changes);
    }

    // ------------------------------------------------ context
    enclosingBraceCommand(pos) {
      const s = this.doc.slice(this.innerStart(), pos);
      let depth = 0;
      for (let k = s.length - 1; k >= 0; k--) {
        const ch = s[k];
        if (s[k - 1] === '\\') { k--; continue; }
        if (ch === '}') depth++;
        else if (ch === '{') {
          if (depth === 0) {
            const m = /\\([A-Za-z]+)\s*$/.exec(s.slice(0, k));
            return m ? m[1] : (k > 0 ? s[k - 1] : '');
          }
          depth--;
        }
      }
      return null;
    }
    mode() {
      const cmd = this.enclosingBraceCommand(this.to);
      // \text{...} contents and environment names are not math
      return cmd && (TEXT_MACROS.includes(cmd) || cmd === 'begin' || cmd === 'end') ? 'text' : 'math';
    }
    innermostEnv(pos) {
      const s = this.doc.slice(this.innerStart(), pos);
      const re = /\\begin\{([^}]*)\}|\\end\{([^}]*)\}|\\[A-Za-z]+|\\[^A-Za-z]|[{}]/g;
      const stack = [];
      let m;
      while ((m = re.exec(s))) {
        if (m[1] !== undefined) stack.push({kind: 'environment', name: m[1]});
        else if (m[2] !== undefined) {
          for (let k = stack.length - 1; k >= 0; k--) if (stack[k].kind === 'environment') { stack.length = k; break; }
        } else if (m[0] === '{') stack.push({kind: 'brace'});
        else if (m[0] === '}') { if (stack.length && stack[stack.length - 1].kind === 'brace') stack.pop(); }
      }
      return stack.length ? stack[stack.length - 1] : {kind: 'math'};
    }
    inMatrix() {
      if (this.mode() !== 'math') return false;
      const env = this.innermostEnv(this.to);
      return env.kind === 'environment' && MATRIX_ENVS.includes(env.name);
    }
    lineAt(pos) {
      const from = this.doc.lastIndexOf('\n', pos - 1) + 1;
      let to = this.doc.indexOf('\n', pos);
      if (to < 0) to = this.doc.length;
      return {from, to, text: this.doc.slice(from, to)};
    }
    withinExcludedEnv(pos) {
      const envs = [['^{', '}'], ['\\pu{', '}']];
      const a = this.doc.slice(this.innerStart(), this.innerEnd());
      const t = pos - this.innerStart();
      outer: for (const [open, close] of envs) {
        let O = a.lastIndexOf(open, t - 1);
        while (O !== -1) {
          const d = matchForward(a, O + open.length - 1, '{', close);
          if (d === null) continue outer;
          if (d >= t && t >= O + open.length) return true;
          if (O <= 0) continue outer;
          O = a.lastIndexOf(open, O - 1);
        }
      }
      return false;
    }

    // ------------------------------------------------ snippet expansion
    expand(from, to, built) {
      if (!built.tabstops.length) { this.apply([{from, to, insert: built.insert}]); this.recompute(); return; }
      this.apply([{from, to, insert: built.insert}]);
      const byIndex = new Map();
      for (const t of built.tabstops) {
        if (!byIndex.has(t.index)) byIndex.set(t.index, []);
        byIndex.get(t.index).push({from: from + t.from, to: from + t.to});
      }
      const newGroups = [...byIndex.keys()].sort((a, b) => a - b).map((k) => ({embed: false, ranges: byIndex.get(k)}));
      const a = this.index;
      if (this.groups[a]) this.groups[a].embed = true;
      this.groups.splice(a, 0, ...newGroups);
      const r0 = newGroups[0].ranges[0];
      this.from = r0.from; this.to = r0.to;
      this.recompute();
    }

    runSnippets(list, key, before) {
      if (this.mode() !== 'math') return false;
      const l = this.to;
      const eff = this.doc.slice(0, l) + key;
      const selText = this.doc.slice(this.from, this.to);
      for (const s of list) {
        if (!s.math) continue;
        const r = processSnippet(s, eff, selText);
        if (!r) continue;
        const T = s.type === 'visual' ? this.from : r.pos;
        if (s.wordB) {
          const prev = this.doc.slice(T - 1, T), next = this.doc.slice(l, l + 1);
          if (!(WORD_DELIMS.includes(prev) && WORD_DELIMS.includes(next))) continue;
        }
        // undo: state before the key, then (for typed triggers) the literal key
        this.pushUndo(before);
        if (key) {
          const keep = this.snap();
          this.apply([{from: this.from, to: this.to, insert: key}], [l + key.length, l + key.length]);
          this.recompute();
          this.undoStack.push(this.snap());
          this.restore(keep);
        }
        this.expand(T, l, r.built);
        if (ENLARGE_TRIGGERS.some((t) => r.built.insert.includes(t))) this.enlargeBrackets();
        this.lastSnippet = s.def;
        return true;
      }
      return false;
    }

    enlargeBrackets() {
      const s = this.innerStart();
      const content = this.doc.slice(s, this.innerEnd());
      const toks = tokenize(content);
      const stack = [];
      const pairs = [];
      for (let i = 0; i < toks.length; i++) {
        const t = toks[i];
        if (LEFTS.has(t.text) && toks[i + 1] && DELIMS.has(toks[i + 1].text)) { stack.push({enlarged: true, open: t, text: toks[i + 1].text}); i++; continue; }
        if (RIGHTS.has(t.text) && toks[i + 1] && DELIMS.has(toks[i + 1].text)) {
          for (let k = stack.length - 1; k >= 0; k--) if (stack[k].enlarged) { stack.length = k; break; }
          i++; continue;
        }
        if (t.text === '(' || t.text === '[' || t.text === '{' || t.text === '\\{') {
          stack.push({enlarged: false, open: t, text: t.text, prev: toks[i - 1]});
          continue;
        }
        const want = {')': '(', ']': '[', '}': '{', '\\}': '\\{'}[t.text];
        if (want) {
          const top = stack[stack.length - 1];
          if (top && !top.enlarged && top.text === want) { stack.pop(); pairs.push({open: top, close: t}); }
        }
      }
      const changes = [];
      for (const {open, close} of pairs) {
        if (open.text === '{') continue;
        if (open.prev && BIG_CMDS.has(open.prev.text)) continue;
        const inner = content.slice(open.open.end, close.start);
        if (ENLARGE_TRIGGERS.every((h) => !inner.includes(h))) continue;
        changes.push({from: s + open.open.start, to: s + open.open.end, insert: '\\left' + open.text + ' '});
        changes.push({from: s + close.start, to: s + close.end, insert: ' \\right' + close.text});
      }
      if (!changes.length) return false;
      this.apply(changes);
      this.recompute();
      return true;
    }

    autofraction(before) {
      if (this.mode() !== 'math') return false;
      const i = this.from, o = this.to;
      if (this.withinExcludedEnv(o)) return false;
      const s = this.innerStart();
      let c = s;
      if (i !== o) c = i;
      else {
        GREEK_SPACE.lastIndex = 0;
        const l = this.doc.slice(s, o).replace(GREEK_SPACE, '$1#$2');
        for (let d = l.length - 1; d >= 0; d--) {
          const m = l.charAt(d);
          if (m === ')' || m === ']' || m === '}') {
            const q = matchBackward(l, d, OPEN_OF[m], m);
            if (q === null) return false;
            d = q;
          }
          if (BREAK_CHARS.includes(m)) { c = d + 1 + s; break; }
        }
      }
      if (c === o) return false;
      let p = this.doc.slice(c, o);
      if (p[0] === '(' && p[p.length - 1] === ')' && matchForward(p, 0, '(', ')') === p.length - 1) p = p.slice(1, -1);
      const head = '\\frac{';
      const built = {insert: '', tabstops: []};
      built.insert = head;
      if (p === '') built.tabstops.push({from: built.insert.length, to: built.insert.length, index: 0});
      else built.insert += p;
      built.insert += '}{';
      built.tabstops.push({from: built.insert.length, to: built.insert.length, index: 1});
      built.insert += '}';
      built.tabstops.push({from: built.insert.length, to: built.insert.length, index: 2});
      this.pushUndo(before);
      if (i === o) {
        const keep = this.snap();
        this.apply([{from: o, to: o, insert: '/'}], [o + 1, o + 1]);
        this.recompute();
        this.undoStack.push(this.snap());
        this.restore(keep);
      }
      this.expand(c, o, built);
      this.enlargeBrackets();
      return true;
    }

    // ------------------------------------------------ tabstops & tabout
    gotoTabstop(dir) {
      const n = this.groups;
      let a = this.index + dir;
      for (;;) {
        const g = n[a];
        if (!g) return false;
        if (g.embed) { a += dir; continue; }
        const r0 = g.ranges[0];
        let sel = [r0.from, r0.to];
        if (this.groupContains(g, this.from, this.to)) sel = [r0.to, r0.to];
        if (sel[0] === this.from && sel[1] === this.to) { a += dir; continue; }
        this.from = sel[0]; this.to = sel[1];
        this.recompute();
        return true;
      }
    }

    tabout() {
      if (this.from !== this.to) return false;
      const r = this.innerStart(), i = this.innerEnd(), l = this.to;
      const u = tokenize(this.doc.slice(r, i));
      const c = l - r;
      let f = u.findIndex((x) => x.end > c);
      if (f === -1) f = u.length;
      for (let x = f; x < u.length; x++) {
        const w = u[x];
        let hit = false;
        if (x > 0 && RIGHTS.has(u[x - 1].text) && DELIMS.has(w.text)) hit = true;
        else if (x > 0 && LEFTS.has(u[x - 1].text) && DELIMS.has(w.text)) hit = false;
        else hit = CLOSERS.has(w.text);
        if (!hit && RIGHTS.has(w.text) && (x + 1 >= u.length || !DELIMS.has(u[x + 1].text))) hit = true;
        if (hit) { this.setSel(r + w.end); return true; }
      }
      if (this.doc.slice(l, i).trim().length !== 0) return false;
      this.setSel(this.userEnd());
      return true;
    }

    reverseTabout() {
      if (this.from !== this.to) return false;
      const r = this.innerStart();
      const u = tokenize(this.doc.slice(r, this.to));
      for (let x = u.length - 1; x >= 0; x--) {
        const w = u[x];
        if (LEFTS.has(w.text)) { this.setSel(r + w.start); return true; }
        if (PAIR_OPENERS.has(w.text) || DELIMS.has(w.text) && x > 0 && LEFTS.has(u[x - 1].text)) {
          const at = (x > 0 && LEFTS.has(u[x - 1].text)) ? u[x - 1].start : w.start;
          if (r + at !== this.to) { this.setSel(r + at); return true; }
        }
      }
      if (this.doc.slice(this.userStart(), this.to).trim().length !== 0) return false;
      this.setSel(this.userStart());
      return true;
    }

    matrixTabout() {
      if (!this.inMatrix()) return false;
      const line = this.lineAt(this.to);
      const rest = this.doc.slice(this.to, line.to);
      const stack = [];
      for (const t of tokenize(rest)) {
        if (PAIR_CLOSERS.has(t.text)) {
          if (stack.length === 0) { this.setSel(this.to + t.end); return true; }
          stack.pop();
        } else if (PAIR_OPENERS.has(t.text)) stack.push(t.text);
      }
      return false;
    }

    matrixCell(before) {
      if (!this.inMatrix() || this.from !== this.to) return false;
      this.pushUndo(before);
      this.apply([{from: this.from, to: this.to, insert: ' & '}], [this.to + 3, this.to + 3]);
      this.recompute();
      return true;
    }

    matrixNewline(before) {
      if (!this.inMatrix()) return false;
      const line = this.lineAt(this.to);
      const m = /(\\begin{[^\]]*}|\\\\|^)((?:\s|&)+)/.exec(line.text);
      const indent = m ? m[2].trimStart() : '';
      const insert = ' \\\\\n' + indent;
      this.pushUndo(before);
      this.expand(this.to, this.to, {insert, tabstops: [{from: insert.length, to: insert.length, index: 0}]});
      return true;
    }

    matrixExit() {
      if (!this.inMatrix()) return false;
      const line = this.lineAt(this.to);
      if (line.to >= this.doc.length) return false;
      const next = this.lineAt(line.to + 1);
      let target = next.to;
      const m = /\\end{([^}]*)}/.exec(next.text);
      if (m && MATRIX_ENVS.includes(m[1])) target = next.from + m.index + m[0].length;
      this.setSel(target);
      return true;
    }

    // ------------------------------------------------ public input API
    key(ch) {
      const before = this.snap();
      if (this.enabled) {
        if (this.runSnippets(AUTO_LIST, ch, before)) return 'snippet';
        if (VISUAL_BY_KEY[ch] && this.runSnippets(VISUAL_BY_KEY[ch], '', before)) return 'snippet';
        if (ch === '/' && this.autofraction(before)) return 'snippet';
        if ((ch === ')' || ch === ']' || ch === '}') && this.from === this.to && this.doc[this.to] === ch) {
          if (this.tabout()) return 'move';
        }
      }
      this.typePlain(ch, before);
      return 'plain';
    }

    typePlain(text, before) {
      const now = Date.now();
      const merge = this.lastPlain && this.lastPlain.pos === this.from && this.from === this.to && now - this.lastPlain.time < 1000;
      if (!merge) this.pushUndo(before || this.snap());
      const at = this.from;
      this.apply([{from: this.from, to: this.to, insert: text}], [at + text.length, at + text.length]);
      this.mirror();
      this.recompute();
      this.lastPlain = {pos: this.to, time: now};
    }

    tab(shift) {
      const before = this.snap();
      if (!this.enabled) return false;
      if (!shift) {
        if (this.runSnippets(TAB_LIST, '', before)) return true;
        if (this.gotoTabstop(1)) return true;
        if (this.matrixTabout()) return true;
        if (this.matrixCell(before)) return true;
        return this.tabout();
      }
      if (this.gotoTabstop(-1)) return true;
      return this.reverseTabout();
    }

    enter(shift) {
      if (!this.enabled) return 'submit';
      const before = this.snap();
      if (!shift && this.matrixNewline(before)) return 'handled';
      if (shift && this.matrixExit()) return 'handled';
      return 'submit';
    }

    backspace(word) {
      const before = this.snap();
      let from = this.from, to = this.to;
      if (from === to) {
        if (from <= this.userStart()) return false;
        if (word) from = this.groupStartBackward(from);
        else {
          from = to - 1;
          const prev = this.doc[from], next = this.doc[to];
          if (this.enabled && PAIRS[prev] && PAIRS[prev] === next && prev.length === 1) to = to + 1;
        }
      }
      this.pushUndo(before);
      this.apply([{from, to, insert: ''}], [from, from]);
      this.mirror();
      this.recompute();
      return true;
    }

    del(word) {
      const before = this.snap();
      let from = this.from, to = this.to;
      if (from === to) {
        if (to >= this.userEnd()) return false;
        to = word ? this.groupEndForward(to) : to + 1;
      }
      this.pushUndo(before);
      this.apply([{from, to, insert: ''}], [from, from]);
      this.mirror();
      this.recompute();
      return true;
    }

    groupStartBackward(pos) {
      const min = this.userStart();
      let p = pos, cat = null;
      while (p > min) {
        const ch = this.doc[p - 1];
        if (ch === '\n' && p !== pos) break;
        const c = charCat(ch);
        if (cat !== null && c !== cat) break;
        if (ch !== ' ' || p !== pos) cat = c;
        p--;
        if (ch === '\n') break;
      }
      return p;
    }
    groupEndForward(pos) {
      const max = this.userEnd();
      let p = pos, cat = null;
      while (p < max) {
        const ch = this.doc[p];
        if (ch === '\n' && p !== pos) break;
        const c = charCat(ch);
        if (cat !== null && c !== cat) break;
        if (ch !== ' ' || p !== pos) cat = c;
        p++;
        if (ch === '\n') break;
      }
      return p;
    }

    // selection set from the outside (arrow keys, mouse), in user coordinates
    select(start, end) {
      const f = start + PRE.length, t = end + PRE.length;
      if (f === this.from && t === this.to) return;
      this.lastPlain = null;
      this.setSel(f, t);
    }
    selectToLineStart() {
      const line = this.lineAt(this.from);
      const start = Math.max(line.from, this.userStart());
      this.from = start;
      this.clampSel();
      this.recompute();
    }

    // text changed by the browser itself (paste, cut, IME, drag)
    external(newText, start, end) {
      const old = this.text;
      if (newText === old) { this.select(start, end); return; }
      let p = 0;
      while (p < old.length && p < newText.length && old[p] === newText[p]) p++;
      let q = 0;
      while (q < old.length - p && q < newText.length - p && old[old.length - 1 - q] === newText[newText.length - 1 - q]) q++;
      const change = {from: PRE.length + p, to: PRE.length + old.length - q, insert: newText.slice(p, newText.length - q)};
      this.pushUndo(this.snap());
      this.apply([change], [start + PRE.length, end + PRE.length]);
      this.mirror();
      this.recompute();
    }
  }

  // run a key sequence: segments of typed text plus special keys
  const SPECIAL = new Set(['⇥', '⇧⇥', '↵', '⇧↵', '⇧Home', '⌫']);
  function simulate(segments, opts) {
    const e = new Engine(opts);
    for (const seg of segments) {
      if (seg === '⇥') e.tab(false);
      else if (seg === '⇧⇥') e.tab(true);
      else if (seg === '↵') e.enter(false);
      else if (seg === '⇧↵') e.enter(true);
      else if (seg === '⇧Home') e.selectToLineStart();
      else if (seg === '⌫') e.backspace(false);
      else for (const ch of seg) e.key(ch);
    }
    return e;
  }
  function keyCount(segments) {
    let n = 0;
    for (const seg of segments) n += SPECIAL.has(seg) ? 1 : [...seg].length;
    return n;
  }

  return {Engine, simulate, keyCount, tokenize, SPECIAL, PRE, POST, _snippets: SNIPPETS};
})();
if (typeof module !== 'undefined') module.exports = LS;
