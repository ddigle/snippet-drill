"""Check the deployed site: same files as docs/, installable as an app, and working offline.

    python tests/check_live.py [https://ddigle.github.io/snippet-drill/]

1. Downloads the served files and compares them byte for byte with docs/.
2. Opens the site in headless Edge (fresh profile), waits for the service worker to cache everything,
   and asks Edge whether the page is installable.
3. Restarts Edge on the same profile with all DNS lookups failing (= no internet), opens the site again,
   and solves one problem through the page.
Talks to Edge over the DevTools protocol with a tiny stdlib-only WebSocket client.
"""
import base64
import json
import os
import shutil
import socket
import struct
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(os.path.dirname(HERE), 'docs')
URL = sys.argv[1] if len(sys.argv) > 1 else 'https://ddigle.github.io/snippet-drill/'
FILES = ['index.html', 'sw.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
         'icons/icon-maskable-512.png', 'vendor/mathjax/tex-svg-full.js']
EDGE_PATHS = [
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
]


class CDP:
    """Just enough WebSocket (RFC 6455) to send DevTools commands and read replies."""

    def __init__(self, ws_url):
        hostport, path = ws_url[len('ws://'):].split('/', 1)
        host, port = hostport.split(':')
        self.sock = socket.create_connection((host, int(port)), timeout=90)
        key = base64.b64encode(os.urandom(16)).decode()
        self.sock.sendall(('GET /%s HTTP/1.1\r\nHost: %s\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                           'Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n' % (path, hostport, key)).encode())
        buf = b''
        while b'\r\n\r\n' not in buf:
            buf += self.sock.recv(4096)
        head, self.buf = buf.split(b'\r\n\r\n', 1)
        if b' 101 ' not in head.split(b'\r\n')[0]:
            raise RuntimeError('websocket handshake failed: ' + head.decode('latin-1'))
        self.next_id = 0

    def _exact(self, n):
        while len(self.buf) < n:
            chunk = self.sock.recv(1 << 16)
            if not chunk:
                raise EOFError('devtools socket closed')
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def _message(self):
        data = b''
        while True:
            b1, b2 = self._exact(2)
            n = b2 & 0x7f
            if n == 126:
                n = struct.unpack('>H', self._exact(2))[0]
            elif n == 127:
                n = struct.unpack('>Q', self._exact(8))[0]
            mask = self._exact(4) if b2 & 0x80 else None
            payload = self._exact(n)
            if mask:
                payload = bytes(c ^ mask[i % 4] for i, c in enumerate(payload))
            op = b1 & 0x0f
            if op == 8:
                raise EOFError('devtools socket closed')
            if op in (9, 10):
                continue
            data += payload
            if b1 & 0x80:
                return json.loads(data.decode('utf-8'))

    def call(self, method, **params):
        self.next_id += 1
        my_id = self.next_id
        payload = json.dumps({'id': my_id, 'method': method, 'params': params}).encode('utf-8')
        n = len(payload)
        head = (struct.pack('>BB', 0x81, 0x80 | n) if n < 126 else
                struct.pack('>BBH', 0x81, 0x80 | 126, n) if n < 65536 else
                struct.pack('>BBQ', 0x81, 0x80 | 127, n))
        mask = os.urandom(4)
        self.sock.sendall(head + mask + bytes(c ^ mask[i % 4] for i, c in enumerate(payload)))
        while True:
            msg = self._message()
            if msg.get('id') == my_id:
                if 'error' in msg:
                    raise RuntimeError(method + ': ' + json.dumps(msg['error'], ensure_ascii=False))
                return msg.get('result', {})

    def js(self, expr):
        r = self.call('Runtime.evaluate', expression=expr, awaitPromise=True, returnByValue=True)
        if 'exceptionDetails' in r:
            raise RuntimeError(json.dumps(r['exceptionDetails'], ensure_ascii=False)[:600])
        return r['result'].get('value')

    def wait_js(self, expr, timeout=40):
        end = time.time() + timeout
        while time.time() < end:
            try:
                v = self.js(expr)
                if v:
                    return v
            except RuntimeError:
                pass
            time.sleep(0.25)
        return None


def edge():
    for p in EDGE_PATHS:
        if os.path.exists(p):
            return p
    sys.exit('msedge.exe not found')


def free_port():
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
    s.close()
    return port


def launch(profile, extra=()):
    port = free_port()
    proc = subprocess.Popen([edge(), '--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
                             '--remote-debugging-port=%d' % port, '--user-data-dir=' + profile,
                             '--window-size=1440,900'] + list(extra) + ['about:blank'],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(150):
        try:
            targets = json.load(urllib.request.urlopen('http://127.0.0.1:%d/json/list' % port, timeout=2))
            pages = [t for t in targets if t.get('type') == 'page']
            if pages:
                return proc, CDP(pages[0]['webSocketDebuggerUrl'])
        except OSError:
            pass
        time.sleep(0.2)
    proc.kill()
    sys.exit('Edge did not start')


def close(proc, cdp):
    try:
        cdp.call('Browser.close')
    except (EOFError, OSError, RuntimeError):
        pass
    try:
        proc.wait(timeout=30)
    except subprocess.TimeoutExpired:
        proc.kill()


results = []


def check(name, ok, info=''):
    results.append(ok)
    print(('PASS ' if ok else 'FAIL ') + name + (('  ' + str(info)) if info else ''))


READY = "document.readyState === 'complete' && window.__drill && window.__drill.ready()"
CACHES = """(async () => {
  const out = {};
  for (const k of await caches.keys()) if (k.startsWith('snippet-drill-'))
    out[k] = (await (await caches.open(k)).keys()).map((r) => r.url.replace(location.origin, ''));
  return out;
})()"""
SOLVE = r"""(async () => {
  const $ = (id) => document.getElementById(id);
  const press = (key, o) => $('input').dispatchEvent(new KeyboardEvent('keydown', Object.assign({key, bubbles: true, cancelable: true}, o || {})));
  const map = {'⇥': ['Tab'], '⇧⇥': ['Tab', true], '↵': ['Enter'], '⇧↵': ['Enter', true]};
  const p = window.__drill.current();
  for (const seg of p.keys) {
    if (map[seg]) press(map[seg][0], {shiftKey: !!map[seg][1]});
    else if (seg === '⇧Home') { const t = $('input'); t.setSelectionRange(0, t.selectionEnd); document.dispatchEvent(new Event('selectionchange')); }
    else for (const ch of seg) press(ch);
  }
  press('Enter', {ctrlKey: true});
  await new Promise((r) => setTimeout(r, 300));
  return p.id + ' -> ' + $('verdict').textContent + ', svg in problem box: ' + $('target').querySelectorAll('svg').length;
})()"""


def main():
    # 1. served files == docs/
    for rel in FILES:
        with open(os.path.join(DOCS, rel.replace('/', os.sep)), 'rb') as f:
            local = f.read()
        req = urllib.request.Request(URL + rel + '?nocache=%d' % time.time(), headers={'Cache-Control': 'no-cache'})
        served = urllib.request.urlopen(req, timeout=60).read()
        check('served %s matches docs/' % rel, served == local, '' if served == local else '%d vs %d bytes' % (len(served), len(local)))

    profile = tempfile.mkdtemp(prefix='drill-live-')
    try:
        # 2. online: page works, service worker caches the site, Edge says it is installable
        proc, cdp = launch(profile)
        cdp.call('Page.enable')
        cdp.call('Page.navigate', url=URL)
        check('page ready online', bool(cdp.wait_js(READY)))
        sw = cdp.wait_js("navigator.serviceWorker.ready.then((r) => r.active && r.active.state === 'activated' && r.active.scriptURL)")
        check('service worker active', bool(sw), sw)
        base = urllib.parse.urlparse(URL).path
        need = [base + rel for rel in ['', 'index.html', 'vendor/mathjax/tex-svg-full.js', 'manifest.webmanifest',
                                      'icons/icon-192.png', 'icons/icon-512.png']]
        cached = {}
        end = time.time() + 40
        while time.time() < end:
            cached = cdp.js(CACHES) or {}
            urls = {u for k, v in cached.items() if k != 'snippet-drill-fonts' for u in v}
            if all(n in urls for n in need):
                break
            time.sleep(0.5)
        urls = {u for k, v in cached.items() if k != 'snippet-drill-fonts' for u in v}
        check('site files cached for offline', all(n in urls for n in need), sorted(urls))
        end = time.time() + 20
        while time.time() < end and not any('fonts.gstatic.com' in u for u in cached.get('snippet-drill-fonts', [])):
            time.sleep(0.5)
            cached = cdp.js(CACHES) or {}
        fonts = cached.get('snippet-drill-fonts', [])
        check('web fonts cached on the first visit', any('fonts.gstatic.com' in u for u in fonts),
              '%d font requests cached' % len(fonts))
        manifest = cdp.call('Page.getAppManifest')
        check('manifest parses without errors', not manifest.get('errors'), manifest.get('errors') or manifest.get('url'))
        inst = cdp.call('Page.getInstallabilityErrors').get('installabilityErrors', [])
        check('Edge reports the page installable', not inst, inst)
        time.sleep(2)  # let the font cache finish writing
        close(proc, cdp)

        # 3. offline: same profile, every DNS lookup fails
        proc, cdp = launch(profile, ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        cdp.call('Page.enable')
        cdp.call('Page.navigate', url=URL)
        ready = cdp.wait_js(READY)
        check('page ready offline', bool(ready))
        if ready:
            net = cdp.js("fetch('https://example.com/', {mode: 'no-cors'}).then(() => 'reached the internet', () => 'no internet')")
            check('really offline (example.com unreachable)', net == 'no internet', net)
            check('served by the service worker', cdp.js('!!navigator.serviceWorker.controller'))
            check('MathJax loaded offline', cdp.js("window.MathJax && MathJax.version") == '3.2.2')
            solved = cdp.js(SOLVE)
            check('a problem solves offline', '정답' in solved and 'svg in problem box: 0' not in solved, solved)
            fonts = cdp.wait_js("[...document.fonts].filter((f) => f.status === 'loaded')"
                                ".map((f) => f.family.replace(/\"/g, '')).filter((n) => /IBM Plex/.test(n))"
                                ".filter((n, i, a) => a.indexOf(n) === i).join(', ')", timeout=15)
            check('web fonts load offline', bool(fonts), fonts or 'system fonts only')
        close(proc, cdp)
    finally:
        shutil.rmtree(profile, ignore_errors=True)

    print('\n%d of %d checks passed' % (sum(results), len(results)))
    sys.exit(0 if all(results) else 1)


if __name__ == '__main__':
    main()
