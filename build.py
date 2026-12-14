"""Build the site: src/*.js inlined into src/template.html -> docs/index.html, plus docs/sw.js.

    python build.py

docs/ is what GitHub Pages serves. Run tests/run_tests.py afterwards.
"""
import hashlib
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
DOCS = os.path.join(ROOT, 'docs')


def read(*parts):
    with open(os.path.join(*parts), encoding='utf-8') as f:
        return f.read()


def write(path, text):
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


page = read(SRC, 'template.html')
parts = {
    '/*__MACROS__*/': read(SRC, 'macros.js'),
    '/*__ENGINE__*/': read(SRC, 'engine.js'),
    '/*__PROBLEMS__*/': read(SRC, 'problems.js'),
    '/*__FORMULAS__*/': '\n'.join(read(SRC, 'formulas%d.js' % i) for i in range(1, 8)),
    '/*__APP__*/': read(SRC, 'app.js'),
}
for key, js in parts.items():
    if '</script' in js.lower():
        sys.exit('script terminator inside ' + key)
    if key not in page:
        sys.exit('placeholder missing: ' + key)
    page = page.replace(key, js)

write(os.path.join(DOCS, 'index.html'), page)

# Cache version: changes whenever any cached file changes, so the service worker re-downloads.
h = hashlib.sha256(page.encode('utf-8'))
for rel in ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'vendor/mathjax/tex-svg-full.js']:
    with open(os.path.join(DOCS, rel), 'rb') as f:
        h.update(f.read())
version = h.hexdigest()[:12]
write(os.path.join(DOCS, 'sw.js'), read(SRC, 'sw.js').replace('__VERSION__', version))

print('docs/index.html', len(page.encode('utf-8')), 'bytes; cache version', version)
