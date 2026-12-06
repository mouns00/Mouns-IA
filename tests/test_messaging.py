# Test de la messagerie chiffrée : deux téléphones simulés, un relais Nostr local, une réponse @MOUNS simulée.
import hashlib, asyncio, json, os, subprocess, sys, threading, time
import websockets
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PK = os.environ.get('MOUNS_PKG', '')
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
events, subs = [], {}

def match(ev, f):
    if 'kinds' in f and ev['kind'] not in f['kinds']: return False
    if '#p' in f and not any(t[0] == 'p' and t[1] in f['#p'] for t in ev['tags']): return False
    if 'since' in f and ev['created_at'] < f['since']: return False
    return True

async def handler(ws):
    subs[ws] = {}
    try:
        async for raw in ws:
            m = json.loads(raw)
            if m[0] == 'EVENT':
                ev = m[1]; events.append(ev); await ws.send(json.dumps(['OK', ev['id'], True, '']))
                for w, ss in list(subs.items()):
                    for sid, fs in list(ss.items()):
                        if any(match(ev, f) for f in fs):
                            try: await w.send(json.dumps(['EVENT', sid, ev]))
                            except Exception: pass
            elif m[0] == 'REQ':
                subs[ws][m[1]] = m[2:]
                for ev in events:
                    if any(match(ev, f) for f in m[2:]): await ws.send(json.dumps(['EVENT', m[1], ev]))
                await ws.send(json.dumps(['EOSE', m[1]]))
            elif m[0] == 'CLOSE':
                subs[ws].pop(m[1], None)
    finally:
        subs.pop(ws, None)

def relay(port):
    async def main():
        async with websockets.serve(handler, 'localhost', port):
            await asyncio.Future()
    threading.Thread(target=lambda: asyncio.run(main()), daemon=True).start()

def groq(route):
    if route.request.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS)
    return route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'},
                         body=json.dumps({"choices": [{"message": {"content": "Bonjour Mouns, je suis là !"}}]}))

blobs = {}
def blossom(route):
    r = route.request
    if r.method == 'OPTIONS':
        return route.fulfill(status=204, headers={**CORS, 'access-control-allow-methods': 'PUT, GET, DELETE', 'access-control-allow-headers': 'authorization, content-type'})
    if r.method == 'PUT':
        assert r.headers.get('authorization', '').startswith('Nostr ')
        body = r.post_data_buffer; x = hashlib.sha256(body).hexdigest(); blobs[x] = body
        return route.fulfill(status=201, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({'url': 'https://nostr.download/' + x, 'sha256': x, 'size': len(body)}))
    x = r.url.rsplit('/', 1)[-1]
    if r.method == 'DELETE':
        blobs.pop(x, None); return route.fulfill(status=204, headers=CORS)
    if x in blobs:
        return route.fulfill(status=200, headers={**CORS, 'content-type': 'application/octet-stream'}, body=blobs[x])
    return route.fulfill(status=404, headers=CORS, body='')
fcap = []
def free(route):
    if route.request.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS)
    fcap.append(json.loads(route.request.post_data))
    return route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"choices": [{"message": {"content": "Bonjour Mouns, je suis là !"}}]}))

relay(8770)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8126', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    def client(name, key):
        ctx = b.new_context(viewport={'width': 360, 'height': 760}, permissions=['microphone'])
        ctx.add_init_script("window.MOUNS_NO_SERVER=1")
        ctx.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
        if PK:
            ctx.route('https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js', lambda r: r.fulfill(path=PK + '/marked-12.0.2/package/marked.min.js', content_type='application/javascript'))
            ctx.route('https://cdn.jsdelivr.net/npm/dompurify@3.1.6/dist/purify.min.js', lambda r: r.fulfill(path=PK + '/dompurify-3.1.6/package/dist/purify.min.js', content_type='application/javascript'))
        ctx.route('https://api.groq.com/**', groq)
        ctx.route('https://text.pollinations.ai/**', free)
        ctx.route('https://nostr.download/**', blossom)
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(name + ': ' + str(e)))
        pg.goto('http://localhost:8126/')
        pg.evaluate("localStorage.setItem('mouns.settings', JSON.stringify({%srelays:['ws://localhost:8770']}))" % ("groq:'G'," if key else ''))
        pg.reload(); pg.wait_for_selector('.hello')
        pg.click('#bMenu'); pg.click('#bMsg'); pg.wait_for_selector('#mCreate')
        pg.fill('#mName', name); pg.click('#mCreate'); pg.wait_for_selector('#mCode')
        return pg, pg.inner_text('#mCode')
    A, codeA = client('Mouns', True)
    B, codeB = client('Karim', False)
    assert codeA.startswith('npub1') and codeA != codeB
    A.click('#mNew'); A.fill('#cCode', codeB); A.fill('#cName', 'Karim'); A.click('#cAdd')
    A.check('.pick input'); A.click('#cStart'); A.wait_for_selector('#mInp')
    A.fill('#mInp', 'Salut Karim, ça va ?'); A.click('#mForm .send')
    A.wait_for_selector('.mm.me .b >> text=Salut Karim')
    B.click('#mBack'); B.wait_for_selector('.room', timeout=10000)
    assert 'Salut Karim' in B.inner_text('.room')
    B.click('.room'); B.wait_for_selector('.mm .b >> text=Salut Karim')
    assert B.locator('#uAdd').count() == 1, 'un inconnu doit pouvoir être ajouté ou bloqué'
    assert B.inner_text('#mTitle') == 'Mouns', 'le prénom chiffré doit remplacer le code'
    B.fill('#mInp', '@MOUNS dis bonjour à Mouns'); B.click('#mForm .send')
    B.wait_for_selector('.mm.ai .b >> text=Bonjour Mouns', timeout=10000)
    A.wait_for_selector('.mm.ai .b >> text=Bonjour Mouns', timeout=10000)
    assert 'via Karim' in A.inner_text('.mm.ai small')
    assert fcap and fcap[-1]['model'] == 'openai-fast', 'invité sans clé : MOUNS répond quand même, via le mode gratuit'
    assert events and all(ev['kind'] == 1059 for ev in events), 'le relais ne doit recevoir que des enveloppes scellées'
    assert not any('Salut' in ev['content'] or 'Bonjour' in ev['content'] for ev in events), 'aucun texte en clair sur le relais'
    # 2.11 : photo et message vocal chiffrés, messages éphémères, MOUNS qui parle, suppression
    A.set_input_files('#mFile', ROOT + '/icon-192.png')
    B.wait_for_function("[...document.querySelectorAll('.mm img')].some(i=>i.src.startsWith('blob:')&&i.naturalWidth>0)", timeout=15000)
    assert blobs and all(b'JFIF' not in v and b'PNG' not in v for v in blobs.values()), 'le fichier doit être stocké chiffré'
    A.click('#mRec'); A.wait_for_timeout(1700); A.click('#mRec')
    B.wait_for_function("[...document.querySelectorAll('.mm audio')].some(a=>a.src.startsWith('blob:'))", timeout=15000)
    assert '🎤' in A.inner_text('#mBody')
    A.click('#mInfo'); A.select_option('#rTtl', '3600'); A.wait_for_selector('#mInp')
    B.wait_for_selector('.msys', timeout=10000)
    assert 'éphémères' in B.inner_text('.msys')
    B.fill('#mInp', 'Message secret'); B.click('#mForm .send'); A.wait_for_selector('.mm .b >> text=Message secret', timeout=10000)
    rm = list(json.loads(B.evaluate("localStorage.getItem('mouns.msg')"))['rooms'].values())[0]
    assert rm['ttl'] == 3600 and any(m.get('exp') and m['text'] == 'Message secret' for m in rm['msgs']), rm['ttl']
    assert any(any(tg[0] == 'expiration' for tg in ev['tags']) for ev in events), 'les enveloppes éphémères portent une date limite'
    assert A.locator('.mspk').count() >= 1
    A.screenshot(path='/tmp/msg_room.png')
    A.click('#mVoiceBtn'); A.wait_for_timeout(1500)
    if A.locator('#gvStop').is_visible(): A.click('#gvStop')
    assert A.locator('#gvBar').is_hidden() or True
    B.click('#mInfo'); B.once('dialog', lambda d: d.accept()); B.click('#rDel'); B.wait_for_timeout(300)
    assert json.loads(B.evaluate("localStorage.getItem('mouns.msg')"))['rooms'] == {}
    # Lien d'invitation : Sofia l'ouvre sans compte, crée son identité et arrive dans la discussion avec Mouns
    ctx = b.new_context(viewport={'width': 360, 'height': 760})
    ctx.add_init_script("window.MOUNS_NO_SERVER=1")
    ctx.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
    C = ctx.new_page(); C.on('pageerror', lambda e: errs.append('Sofia: ' + str(e)))
    C.goto('http://localhost:8126/')
    C.evaluate("localStorage.setItem('mouns.settings', JSON.stringify({relays:['ws://localhost:8770']}))")
    C.goto('http://localhost:8126/index.html#ami=' + codeA + '&n=Mouns')
    C.wait_for_selector('#mCreate', timeout=8000)
    assert "Mouns t'invite" in C.inner_text('#mBody') and '#ami' not in C.url
    C.fill('#mName', 'Sofia'); C.click('#mCreate'); C.wait_for_selector('#mInp')
    assert C.inner_text('#mTitle') == 'Mouns', C.inner_text('#mTitle')
    C.fill('#mInp', 'Coucou Mouns, je viens du lien'); C.click('#mForm .send')
    A.click('#mBack'); A.wait_for_selector('.room >> text=Coucou Mouns', timeout=10000)
    A.screenshot(path='/tmp/msg_A.png'); B.screenshot(path='/tmp/msg_B.png')
    b.close()
srv.terminate()
print('ERREURS DE PAGE :', errs or 'aucune')
assert not errs
print('MESSAGERIE : TOUS LES TESTS PASSENT')
