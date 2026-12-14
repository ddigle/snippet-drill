"""Run every test in headless Edge (Windows) and print a summary.

    python build.py && python tests/run_tests.py

Engine tests load src/*.js directly. Grading and UI tests inject a test script into the built
docs/index.html, so they check exactly the page that GitHub Pages serves.
"""
import html
import os
import re
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, 'out')
EDGE_PATHS = [
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
]


def edge():
    for p in EDGE_PATHS:
        if os.path.exists(p):
            return p
    sys.exit('msedge.exe not found')


def file_url(path):
    return 'file:///' + os.path.abspath(path).replace('\\', '/')


def dump(path, size=None, budget=20000):
    """Load a page in a fresh headless profile and return the DOM after the virtual-time budget."""
    prof = tempfile.mkdtemp(prefix='drill-prof-')
    cmd = [edge(), '--headless', '--disable-gpu', '--no-first-run', '--hide-scrollbars',
           '--user-data-dir=' + prof, '--virtual-time-budget=%d' % budget]
    if size:
        cmd.append('--window-size=%d,%d' % size)
    cmd += ['--dump-dom', file_url(path)]
    try:
        res = subprocess.run(cmd, capture_output=True, timeout=900)
    finally:
        shutil.rmtree(prof, ignore_errors=True)
    return res.stdout.decode('utf-8', 'replace')


def pre(dom, pre_id):
    m = re.search(r'<pre id="%s"[^>]*>(.*?)</pre>' % re.escape(pre_id), dom, re.S)
    return html.unescape(m.group(1)).strip() if m else None


def harness(name, script):
    """docs/index.html + one test script, written to tests/out/<name>.html."""
    page = open(os.path.join(ROOT, 'docs', 'index.html'), encoding='utf-8').read()
    page = page.replace('src="vendor/', 'src="../../docs/vendor/')
    js = open(os.path.join(HERE, script), encoding='utf-8').read()
    assert '</body>' in page
    page = page.replace('</body>', '<script>\n' + js + '\n</script>\n</body>')
    path = os.path.join(OUT, name + '.html')
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(page)
    return path


def counted(label, text, prefix):
    """Tests that end in 'pass=N fail=M'."""
    if text is None:
        return label, False, 'no result (page did not finish)'
    first = text.splitlines()[0]
    ok = first.startswith(prefix) and re.search(r'\bfail=0\b', first) is not None
    return label, ok, text if not ok else first


def ui_sweep(label, text):
    if text is None:
        return label, False, 'no result (page did not finish)'
    ok = 'SCROLLS' not in text and not re.search(r'wrong [1-9]', text) and 'covered' in text
    return label, ok, text


def main():
    os.makedirs(OUT, exist_ok=True)
    if not os.path.exists(os.path.join(ROOT, 'docs', 'index.html')):
        sys.exit('run build.py first')
    jobs = [
        lambda: counted('engine (drill keys)', pre(dump(os.path.join(HERE, 'test.html')), 'out'), 'RESULT'),
        lambda: counted('engine (formula keys)', pre(dump(os.path.join(HERE, 'test-f.html')), 'out'), 'FRESULT'),
        lambda: counted('grading (drill)', pre(dump(harness('check', 'check.js')), 'check-out'), 'CHECK'),
        lambda: counted('grading (formulas)', pre(dump(harness('check-f', 'check-f.js')), 'checkf-out'), 'CHECKF'),
        lambda: counted('UI behaviour 1440x900',
                        pre(dump(harness('ui', 'check-ui.js'), (1440, 900), 120000), 'ui-out'), 'UI'),
    ]
    for size in [(1440, 900), (1280, 800), (1920, 1080)]:
        jobs.append(lambda size=size: ui_sweep(
            'UI sweep, all problems %dx%d' % size,
            pre(dump(harness('ui2-%dx%d' % size, 'check-ui2.js'), size, 300000), 'ui2-out')))
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(lambda job: job(), jobs))
    failed = 0
    for label, ok, detail in results:
        failed += not ok
        print(('PASS ' if ok else 'FAIL ') + label)
        for line in detail.splitlines():
            print('     ' + line)
    print('\n%d of %d test groups passed' % (len(results) - failed, len(results)))
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
