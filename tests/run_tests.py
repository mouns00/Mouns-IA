import json, subprocess, time, base64, sys, os, datetime, re
from playwright.sync_api import sync_playwright

# Tests automatiques de MOUNS : réponses des fournisseurs simulées, aucune vraie clé.
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PK = os.environ.get('MOUNS_PKG', '')  # copie locale de marked/DOMPurify (facultatif)
sw = open(ROOT + '/sw.js').read()
assert len(sw) > 500 and "addEventListener('fetch'" in sw, 'sw.js vide ou sans cache hors ligne'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8123', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)

APP = '<!DOCTYPE html><html><head><title>t</title></head><body><h1 id="x">KO</h1><script>localStorage.setItem("a","1");document.getElementById("x").textContent="JEU "+localStorage.getItem("a")</script></body></html>'
t1 = "Salut **Mouns** ! Voici ton jeu :\n\n```html\n" + APP + "\n```\n"
ev = [{"candidates": [{"content": {"parts": [{"text": t1}], "role": "model"}}]},
      {"candidates": [{"content": {"parts": [{"text": "Amuse-toi bien."}], "role": "model"}, "finishReason": "STOP",
                       "groundingMetadata": {"groundingChunks": [{"web": {"uri": "https://example.com/a", "title": "lemonde.fr"}}],
                                             "searchEntryPoint": {"renderedContent": "<style>.c{color:#0f0}</style><div class=c>Suggestions Google</div>"}}}]}]
sse = "".join("data: " + json.dumps(e) + "\r\n\r\n" for e in ev)
png = base64.b64encode(open(ROOT + '/icon-192.png', 'rb').read()).decode()
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
cap = {}

def gem(route):
    r = route.request
    if r.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS)
    if 'streamGenerateContent' in r.url:
        bd = json.loads(r.post_data)
        if 'tools' in bd:
            cap['tried_tools'] = True
            return route.fulfill(status=429, headers={**CORS, 'content-type': 'application/json'}, body='{"error":{"code":429,"message":"quota"}}')
        cap['body'] = bd; cap['url'] = r.url
        return route.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body=sse)
    if 'flash-image' in r.url:
        return route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'},
                             body=json.dumps({"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "image/png", "data": png}}]}}]}))
    route.fulfill(status=404, headers=CORS, body='{"error":{"message":"not found"}}')

gcap = []
def groq(route):
    r = route.request
    if r.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS)
    bd = json.loads(r.post_data); gcap.append(bd)
    if 'tools' in bd:
        return route.fulfill(status=400, headers={**CORS, 'content-type': 'application/json'}, body='{"error":{"message":"browser_search not available"}}')
    if not bd.get('stream'):
        return route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"choices": [{"message": {"content": "a cute tiger cub, cinematic light"}}]}))
    ch = [{"choices": [{"delta": {"content": "Turbo "}}]}, {"choices": [{"delta": {"content": "OK **rapide**"}}]}]
    return route.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body="".join("data: " + json.dumps(c) + "\n\n" for c in ch) + "data: [DONE]\n\n")
pcap = []; pbody = []
TODAY = datetime.date.today().isoformat()
DUE = (datetime.date.today() + datetime.timedelta(days=45)).isoformat()
def pol(route):
    r = route.request
    if r.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS)
    pcap.append((r.url, r.headers.get('authorization')))
    if '/v1/chat/completions' in r.url:
        bd = json.loads(r.post_data); pbody.append(bd)
        if not bd.get('stream'):
            doc = {"magasin": "Carrefour", "date": TODAY, "total": 23.5, "categorie": "courses"} if 'magasin' in r.post_data else {"nom": "Passeport de Mounir", "type": "passport", "date_fin": datetime.date.fromisoformat(DUE).strftime("%d/%m/%Y"), "note": "À renouveler en mairie."}
            return route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"choices": [{"message": {"content": "Voici : " + json.dumps(doc)}}]}))
        ch = [{"choices": [{"delta": {"content": "Génie "}}]}, {"choices": [{"delta": {"content": "**répond**"}}]}]
        if 'Retiens' in str(bd['messages'][-1]['content']):
            ch.append({"choices": [{"delta": {"content": "\n\n[[retenir: Prénom : Mouns]]"}}]})
        return route.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body="".join("data: " + json.dumps(c) + "\n\n" for c in ch) + "data: [DONE]\n\n")
    if '/v1/audio/speech' in r.url:
        pbody.append(json.loads(r.post_data))
        return route.fulfill(status=200, headers={**CORS, 'content-type': 'audio/mpeg'}, body=b'ID3' + bytes(64))
    return route.fulfill(status=200, headers={**CORS, 'content-type': 'image/png'}, body=open(ROOT + '/icon-192.png', 'rb').read())
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 360, 'height': 760}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.add_init_script("window.MOUNS_NO_SERVER=1")
    ctx.route('https://generativelanguage.googleapis.com/**', gem)
    if PK: ctx.route('https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js', lambda r: r.fulfill(path=PK + '/marked-12.0.2/package/marked.min.js', content_type='application/javascript'))
    if PK: ctx.route('https://cdn.jsdelivr.net/npm/dompurify@3.1.6/dist/purify.min.js', lambda r: r.fulfill(path=PK + '/dompurify-3.1.6/package/dist/purify.min.js', content_type='application/javascript'))
    ctx.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
    pg.goto('http://localhost:8123/')
    pg.wait_for_selector('.hello')
    pg.screenshot(path='/tmp/s1.png')
    # 2.8 : sans aucune clé, MOUNS répond tout de suite (Pollinations anonyme)
    fcap = []
    def free(route):
        r = route.request
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        fcap.append((json.loads(r.post_data), r.headers.get('authorization')))
        ch = [{"model": "gpt-6-luna-classic", "choices": [{"delta": {"content": "Salut, je suis "}}]}, {"model": "gpt-6-luna-classic", "choices": [{"delta": {"content": "MOUNS gratuit."}}]}]
        route.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body="".join("data: " + json.dumps(c) + "\n\n" for c in ch) + "data: [DONE]\n\n")
    ctx.route('https://text.pollinations.ai/**', free)
    assert pg.inner_text('#modeTxt') == 'Gratuit' and pg.locator('#hSetup').count() == 1 and pg.evaluate("document.getElementById('bWeb').hidden")
    pg.fill('#inp', 'Bonjour'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_selector('.msg.m .mact', timeout=8000)
    fb, fauth = fcap[-1]
    assert 'MOUNS gratuit' in pg.inner_text('.msg.m .body') and not pg.locator('#setSheet.open').count()
    assert fauth is None and fb['model'] == 'openai-fast' and fb['stream'] and isinstance(fb['seed'], int) and fb['messages'][0]['role'] == 'system' and fb['messages'][-1]['content'] == 'Bonjour', fb
    assert pg.inner_text('.mact .mdl') == 'gpt-6-luna-classic'
    ctx.unroute('https://text.pollinations.ai/**')
    ctx.route('https://text.pollinations.ai/**', lambda r: r.fulfill(status=403, headers=CORS, body='{"error":"Missing Turnstile token"}'))
    pg.fill('#inp', 'Encore'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_selector('#setSheet.open', timeout=8000)
    assert 'Connecter Pollinations' in pg.inner_text('#setMsg') and 'Connecter Pollinations' in pg.inner_text('.msg.m:last-child .body')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.removeItem('mouns.chats')")
    pg.evaluate("localStorage.setItem('mouns.settings', JSON.stringify({key:'TEST'}))")
    pg.reload(); pg.wait_for_selector('.hello')
    assert pg.locator('#hSetup').count() == 0, 'setup button should hide once key exists'
    pg.click('#bPlus'); pg.click('#plusSheet [data-m=app]')
    pg.fill('#inp', 'Fais-moi un jeu')
    pg.dispatch_event('#inp', 'input')
    pg.click('#bSend')
    pg.wait_for_selector('.tb.run', timeout=8000)
    body = cap['body']
    assert cap.get('tried_tools') and 'tools' not in body and 'gemini-3.8-flash' in cap['url'], cap.get('url')
    assert pg.locator('.hint', has_text='Recherche web désactivée').count() == 1
    assert 'on' not in pg.get_attribute('#bWeb', 'class')
    assert 'MOUNS' in body['system_instruction']['parts'][0]['text']
    assert body['contents'][-1]['parts'][-1]['text'].endswith('tactile.]'), body['contents'][-1]
    assert pg.locator('.src a').inner_text() == 'lemonde.fr'
    pg.screenshot(path='/tmp/s2.png')
    pg.click('.tb.run')
    pg.wait_for_selector('#runner.open')
    txt = pg.frame_locator('#frame').locator('#x').inner_text(timeout=5000)
    assert txt == 'JEU 1', txt
    pg.click('#rClose'); pg.wait_for_timeout(300)
    assert not pg.locator('#runner.open').count(), 'runner should close'
    pg.click('#bPlus'); pg.click('#plusSheet [data-m=image]')
    pg.fill('#inp', 'un tigre'); pg.dispatch_event('#inp', 'input')
    pg.click('#bSend')
    pg.wait_for_selector('.media img', timeout=8000)
    assert pg.locator('.media img').last.get_attribute('src').startswith('data:image/png')
    pg.reload(); pg.wait_for_selector('.hello')
    assert "Comment je peux t'aider" in pg.inner_text('.hello') and pg.locator('.sugg button').count() == 4
    pg.click('#bMenu'); pg.click('#hist [data-id]'); pg.wait_for_selector('.msg')
    n = pg.locator('.msg').count()
    pg.click('#bMenu'); pg.click('#bSet'); pg.wait_for_selector('#setSheet.open')
    pg.click('#setSheet [data-close]'); pg.wait_for_timeout(300)
    assert not pg.locator('#setSheet.open').count(), 'settings should close'
    pg.click('#bMenu'); pg.click('#bSet'); pg.wait_for_selector('#setSheet.open'); pg.select_option('#sTheme', 'light')
    assert pg.get_attribute('html', 'data-theme') == 'light'
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    assert not pg.locator('#setSheet.open').count(), 'Echap doit fermer les reglages'
    pg.click('#bMenu'); pg.click('[data-v=crea]'); pg.wait_for_selector('#vCrea .crow')
    pg.click('#vCrea .tb.run'); pg.wait_for_selector('#runner.open')
    assert pg.frame_locator('#frame').locator('#x').inner_text(timeout=5000) == 'JEU 1'
    pg.click('#rClose'); pg.wait_for_timeout(300)
    assert not pg.locator('#runner.open').count() and not pg.locator('#histSheet.open').count()
    pg.click('#bMenu'); pg.fill('#hSearch', 'introuvable-xyz'); assert 'Aucun résultat' in pg.inner_text('#hist'); pg.fill('#hSearch', ''); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    pg.set_viewport_size({'width': 884, 'height': 1000})
    pg.screenshot(path='/tmp/s3.png')
    print('messages after reload:', n)
    ctx.route('https://api.groq.com/**', groq)
    ctx.route('https://gen.pollinations.ai/**', pol)
    pg.evaluate("localStorage.setItem('mouns.settings', JSON.stringify({key:'TEST',groq:'G',pol:'P',web:true,brainOn:'groq',imgDay:new Date().toDateString()}));localStorage.removeItem('mouns.chats')")
    pg.set_viewport_size({'width': 360, 'height': 760}); pg.reload(); pg.wait_for_selector('.hello')
    assert pg.inner_text('#modeTxt') == 'Turbo', pg.inner_text('#modeTxt')
    pg.locator('#chips [data-x=mode]').count() and pg.click('#chips [data-x=mode]'); pg.fill('#inp', 'Salut'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_selector('.mact', timeout=8000)
    body_txt = pg.inner_text('.msg.m .body')
    assert 'Turbo OK' in body_txt and 'Recherche web indisponible' in body_txt, body_txt
    assert gcap[-1]['model'] == 'openai/gpt-oss-120b' and gcap[-1]['reasoning_effort'] == 'low', gcap[-1]
    pg.click('#bPlus'); pg.click('#bDeep'); pg.click('#plusSheet [data-m=image]'); pg.fill('#inp', 'un tigre'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_selector('.media img[src^="data:image/png"]', timeout=8000)
    assert pcap and pcap[-1][1] == 'Bearer P' and 'flux.1.1-pro' in pcap[-1][0] and 'cute%20tiger' in pcap[-1][0], pcap
    pg.screenshot(path='/tmp/s4.png')
    pg.click('.media img'); pg.wait_for_selector('#viewer.open'); pg.click('#vwClose'); pg.wait_for_timeout(300)
    assert not pg.locator('#viewer.open').count()
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin='http://localhost:8123')
    pg.evaluate("navigator.clipboard.writeText('gsk_NOUVELLE')")
    pg.click('#bMenu'); pg.click('#bSet'); pg.wait_for_selector('#setSheet.open'); pg.click('#bPaste'); pg.wait_for_timeout(200)
    assert 'Groq' in pg.inner_text('#setMsg') and json.loads(pg.evaluate("localStorage.getItem('mouns.settings')"))['groq'] == 'gsk_NOUVELLE'
    with pg.expect_download() as d:
        pg.click('#bExport')
    data = json.loads(open(d.value.path(), encoding='utf-8').read())
    assert d.value.suggested_filename.startswith('mouns-donnees-') and data['chats'] and 'groq' not in data['settings'] and 'key' not in data['settings'] and 'pol' not in data['settings']
    # v2.5 : clé pk_ refusée, connexion Pollinations (PKCE), Génie, voix naturelle
    pg.evaluate("navigator.clipboard.writeText('pk_PUBLIQUE')"); pg.click('#bPaste'); pg.wait_for_timeout(200)
    assert 'Connecter Pollinations' in pg.inner_text('#setMsg') and json.loads(pg.evaluate("localStorage.getItem('mouns.settings')"))['pol'] == 'P'
    acap = []; tcap = []
    def auth(route):
        acap.append(route.request.url); route.fulfill(status=200, content_type='text/html', body='<p>auth</p>')
    def tok(route):
        r = route.request
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        tcap.append(r.post_data)
        route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"access_token": "sk_NEW", "expires_in": 3600}))
    ctx.route('https://enter.pollinations.ai/authorize**', auth)
    ctx.route('https://enter.pollinations.ai/api/oauth/token', tok)
    pg.evaluate("localStorage.setItem('mouns.settings','{}')"); pg.reload(); pg.wait_for_selector('#hSetup')
    pg.click('#bMenu'); pg.click('#bSet'); pg.wait_for_selector('#setSheet.open'); pg.click('#bPolConnect')
    pg.wait_for_url('https://enter.pollinations.ai/**')
    from urllib.parse import urlparse, parse_qs
    import hashlib
    q = {k: v[0] for k, v in parse_qs(urlparse(acap[-1]).query).items()}
    assert q['redirect_uri'] == 'http://localhost:8123/' and q['code_challenge_method'] == 'S256' and q['response_type'] == 'code' and 'audio' in q['models'], q
    pg.goto('http://localhost:8123/?code=C0DE&state=' + q['state'])
    pg.wait_for_function("JSON.parse(localStorage.getItem('mouns.settings')||'{}').pol==='sk_NEW'", timeout=8000)
    form = {k: v[0] for k, v in parse_qs(tcap[-1]).items()}
    chal = base64.urlsafe_b64encode(hashlib.sha256(form['code_verifier'].encode()).digest()).decode().rstrip('=')
    assert form['code'] == 'C0DE' and form['grant_type'] == 'authorization_code' and form['redirect_uri'] == 'http://localhost:8123/' and chal == q['code_challenge'], form
    assert '?code' not in pg.url and pg.inner_text('#modeTxt') == 'Génie', (pg.url, pg.inner_text('#modeTxt'))
    assert pg.locator('#hSetup').count() == 0
    pg.fill('#inp', 'Explique-moi'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_selector('.mact .mdl', timeout=8000)
    gb = [x for x in pbody if 'messages' in x][-1]
    assert gb['model'] == 'openai/gpt-6.2-sol' and gb['stream'] and gb['messages'][0]['role'] == 'system' and gb['reasoning_effort'] == 'low', gb
    assert 'Génie répond' in pg.inner_text('.msg.m .body') and pg.inner_text('.mact .mdl') == 'gpt-6.2-sol' and pcap[-1][1] == 'Bearer sk_NEW'
    pg.click('#bMenu'); pg.click('#bSet'); pg.wait_for_selector('#setSheet.open')
    assert 'Connecté' in pg.inner_text('#polInfo')
    pg.select_option('#sVoice', 'fr-FR-Marc'); pg.click('#bVoiceTest')
    for _ in range(50):
        if any('voice' in x for x in pbody): break
        pg.wait_for_timeout(100)
    vb = [x for x in pbody if 'voice' in x][-1]
    assert vb['model'] == 'microsoft/mai-voice-2.1' and vb['voice'] == 'fr-FR-Marc' and 'MOUNS' in vb['input'], vb
    pg.screenshot(path='/tmp/s5.png')
    # Papio : photo lue par le Génie, vérification, rappel agenda, carte d'accueil
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.removeItem('mouns.chats')"); pg.reload(); pg.wait_for_selector('.hello')
    pg.click('#bMenu'); pg.click('#bPapio'); pg.wait_for_selector('#papio.open #pPhoto')
    pg.set_input_files('#pFile', ROOT + '/icon-192.png'); pg.wait_for_selector('#pSave', timeout=8000)
    assert pg.input_value('#pName') == 'Passeport de Mounir' and pg.input_value('#pDate') == DUE and pg.input_value('#pKind') == 'passport'
    pb = [x for x in pbody if 'messages' in x and not x.get('stream')][-1]
    assert pb['model'] == 'openai/gpt-6.2-sol' and pb['messages'][0]['content'][1]['type'] == 'image_url', pb['messages'][0]['content'][1]['type']
    pg.click('#pSave'); pg.wait_for_selector('.pap')
    assert 'Passeport de Mounir' in pg.inner_text('.pap') and 'Dans 45 j' in pg.inner_text('.pap .pc'), pg.inner_text('.pap')
    with pg.expect_download() as d:
        pg.click('[data-ics]')
    ics = open(d.value.path(), encoding='utf-8').read()
    assert ics.startswith('BEGIN:VCALENDAR') and 'TRIGGER:-P60D' in ics and 'DTSTART;VALUE=DATE:' + DUE.replace('-', '') in ics and 'SUMMARY:Papio : fin de Passeport de Mounir' in ics, ics
    pg.screenshot(path='/tmp/s6.png')
    pg.click('#pBack'); pg.wait_for_timeout(300)
    assert not pg.locator('#papio.open').count() and '1 papier à renouveler' in pg.inner_text('#hPapio')
    pg.click('#hPapio'); pg.click('#pStop'); pg.wait_for_timeout(500)
    assert not pg.locator('#papio.open').count() and pg.input_value('#inp').startswith('Aide-moi à résilier')
    # 2.7 : mémoire, modifier un message, renommer, budget, démarches
    pg.fill('#inp', "Retiens que je m'appelle Mouns"); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_selector('.memc', timeout=8000)
    assert 'Prénom : Mouns' in pg.inner_text('.memc') and '[[' not in pg.inner_text('.msg.m .body')
    assert json.loads(pg.evaluate("localStorage.getItem('mouns.mem')"))[0]['t'] == 'Prénom : Mouns'
    pg.fill('#inp', 'Et moi ?'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_function("document.querySelectorAll('.msg.m .mact').length>=2", timeout=8000)
    sysmsg = [x for x in pbody if x.get('stream')][-1]['messages'][0]['content']
    assert 'Prénom : Mouns' in sysmsg and '[[retenir' in sysmsg
    pg.locator('.msg.u .ued').nth(1).click()
    assert pg.input_value('#inp') == 'Et moi ?' and pg.locator('.msg').count() == 2
    pg.click('#bMenu'); pg.wait_for_selector('#histSheet.open')
    pg.once('dialog', lambda dg: dg.accept('Ma conversation'))
    pg.click('#hist [data-ren]'); pg.wait_for_selector('#hist >> text=Ma conversation')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    pg.click('#bMenu'); pg.click('#bSet'); pg.wait_for_selector('#setSheet.open')
    assert 'Prénom : Mouns' in pg.inner_text('#memList') and pg.get_attribute('a.apk', 'href') == 'MOUNS-AI.apk'
    pg.click('#memList [data-mi="0"]')
    assert json.loads(pg.evaluate("localStorage.getItem('mouns.mem')")) == []
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    pg.click('#bMenu'); pg.wait_for_selector('#histSheet.open'); pg.click('#bNew'); pg.wait_for_selector('.hello'); pg.click('#bMenu'); pg.click('#bBudget')
    pg.screenshot(path='/tmp/s7.png')
    pg.wait_for_selector('#mod.open #uPhoto')
    pg.set_input_files('#uFile', ROOT + '/icon-192.png'); pg.wait_for_selector('#uSave', timeout=8000)
    assert pg.input_value('#uShop') == 'Carrefour' and pg.input_value('#uTot') == '23,5' and pg.input_value('#uCat') == 'courses'
    pg.click('#uSave'); pg.wait_for_selector('.bitem')
    assert '23,50' in pg.inner_text('.btot') and 'Carrefour' in pg.inner_text('.bitem')
    with pg.expect_download() as d:
        pg.click('#uCsv')
    csv = open(d.value.path(), encoding='utf-8-sig').read()
    assert 'Carrefour;Courses;23,5' in csv, csv
    pg.screenshot(path='/tmp/s8.png')
    pg.click('#uTips'); pg.wait_for_function("document.querySelectorAll('.msg.m .mact').length>=1", timeout=8000)
    assert 'Voici mes dépenses' in str([x for x in pbody if x.get('stream')][-1]['messages'][-1]['content'])
    pg.click('#bMenu'); pg.wait_for_selector('#histSheet.open'); pg.click('#bNew'); pg.wait_for_selector('.hello')
    pg.click('#bMenu'); pg.click('#histSheet [data-mod=demarches]'); pg.wait_for_selector('#mod.open .mlist')
    assert pg.locator('.mlist button').count() == 6
    pg.click('.mlist button[data-i="1"]'); pg.wait_for_timeout(500)
    assert not pg.locator('#mod.open').count() and pg.input_value('#inp').startswith('Explique-moi simplement mes impôts')
    # 2.9 : partage, Papio à la main (ajout, modification, suppression, renouvellement), question d'actualité vers Turbo
    pg.click('#bMenu'); pg.wait_for_selector('#histSheet.open'); pg.click('#bShare'); pg.wait_for_timeout(300)
    shared = pg.evaluate("navigator.clipboard.readText()")
    assert 'http://localhost:8123/' in shared and 'MOUNS-AI.apk' in shared, shared
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    pg.click('#bMenu'); pg.wait_for_selector('#histSheet.open'); pg.click('#bPapio'); pg.wait_for_selector('#papio.open #pHand')
    n0 = pg.locator('.pap').count()
    later = (datetime.date.today() + datetime.timedelta(days=100)).isoformat()
    pg.click('#pHand'); pg.fill('#pName', 'Assurance auto'); pg.select_option('#pKind', 'insurance'); pg.fill('#pDate', later); pg.click('#pSave')
    pg.wait_for_function("document.querySelectorAll('.pap').length===%d" % (n0 + 1))
    row = pg.locator('.pap', has_text='Assurance auto')
    assert 'Valable' in row.inner_text()
    row.locator('[data-ed]').click(); pg.fill('#pNote', 'Contrat 123'); pg.click('#pSave'); pg.wait_for_selector('.pap >> text=Contrat 123')
    pg.once('dialog', lambda dg: dg.accept())
    pg.locator('.pap', has_text='Assurance auto').locator('[data-ed]').click(); pg.click('#pDel')
    pg.wait_for_function("document.querySelectorAll('.pap').length===%d" % n0)
    assert not any(x['name'] == 'Assurance auto' for x in json.loads(pg.evaluate("localStorage.getItem('mouns.papio')")))
    pg.click('.pap [data-renew]'); pg.wait_for_function("document.querySelectorAll('.msg.m .mact').length>=1", timeout=8000)
    assert not pg.locator('#papio.open').count() and 'renouveler' in str([x for x in pbody if 'messages' in x][-1]['messages'][-1]['content'])
    assert pg.locator('.mact [data-a=share]').count() >= 1
    pg.evaluate("localStorage.setItem('mouns.settings', JSON.stringify({pol:'sk_NEW',groq:'gsk_T',web:true,brainOn:'pol'}))"); pg.reload(); pg.wait_for_selector('.hello')
    assert pg.inner_text('#modeTxt') == 'Génie'
    npb = len(pbody)
    pg.fill('#inp', "Quoi de neuf aujourd'hui ?"); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_selector('.msg.m .mact', timeout=8000)
    assert any(any(tl['function']['name'] == 'actualites' for tl in x.get('tools', [])) for x in pbody[npb:]), 'question d actualite -> MOUNS cherche lui-meme'
    pg.evaluate("localStorage.setItem('mouns.settings', JSON.stringify({pol:'sk_NEW',read:true,brainOn:'pol',voice:'fr-FR-Soleil'}))"); pg.reload(); pg.wait_for_selector('.hello')
    nv = len([x for x in pbody if 'voice' in x])
    pg.fill('#inp', 'Explique-moi'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend'); pg.wait_for_selector('.msg.m .mact', timeout=8000)
    for _ in range(30):
        if len([x for x in pbody if 'voice' in x]) > nv: break
        pg.wait_for_timeout(100)
    said = [x['input'] for x in pbody if 'voice' in x][nv:]
    assert said == ['Génie répond'], said
    # 2.12 : MOUNS fait la recherche lui-même (mode gratuit + OpenStreetMap), avec sources
    rcap = []
    def free2(route):
        r = route.request
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        bd = json.loads(r.post_data); rcap.append(bd)
        tool = [m for m in bd['messages'] if m['role'] == 'tool']
        if not tool:
            msg = {"role": "assistant", "content": "", "tool_calls": [{"id": "c1", "type": "function", "function": {"name": "chercher_lieu", "arguments": json.dumps({"nom": "Ferme de l'Oiselet", "ville": "Sarrians"})}}]}
        else:
            info = json.loads(tool[-1]['content'])[0]
            msg = {"role": "assistant", "content": "La Ferme de l'Oiselet est ouverte " + info['horaires'] + ", téléphone " + info['telephone'] + "."}
        route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"choices": [{"message": msg}]}))
    ncap = []
    def osm(route):
        ncap.append(route.request.url)
        route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps([{"name": "Ferme de l'Oiselet", "display_name": "Ferme de l'Oiselet, Sarrians, Vaucluse, France", "type": "farm", "osm_type": "node", "osm_id": 42, "extratags": {"opening_hours": "We-Su 10:00-18:00", "phone": "+33 4 90 00 00 00", "website": "https://ferme.example"}}]))
    ctx.unroute('https://text.pollinations.ai/**'); ctx.route('https://text.pollinations.ai/**', free2)
    ctx.route('https://nominatim.openstreetmap.org/**', osm)
    pg.evaluate("localStorage.setItem('mouns.settings', JSON.stringify({web:true}))"); pg.reload(); pg.wait_for_selector('.hello')
    pg.fill('#inp', "Quels sont les horaires de la Ferme de l'Oiselet à Sarrians ?"); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_selector('.msg.m .mact', timeout=10000)
    body = pg.inner_text('.msg.m .body')
    assert 'We-Su 10:00-18:00' in body and '+33 4 90 00 00 00' in body, body
    assert ncap and 'Sarrians' in ncap[0] and 'OpenStreetMap' in pg.inner_text('.msg.m .src')
    assert rcap[0]['tools'] and rcap[0]['messages'][0]['content'].count('RECHERCHE') == 1
    ctx.set_offline(True)
    pg.fill('#inp', 'Tu es là ?'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_selector('.msg.m:last-child .err', timeout=8000)
    assert "Pas d'internet" in pg.inner_text('.msg.m:last-child .err')
    pg.click('#bMic'); pg.wait_for_timeout(200)
    assert 'internet' in pg.inner_text('#status')
    ctx.set_offline(False)
    # 2.13 : image gratuite limitée -> MOUNS patiente puis affiche la vraie image (jamais l'image « Busy »)
    icap = []
    def anon(route):
        icap.append(route.request.url)
        if len(icap) == 1:
            return route.fulfill(status=402, headers={**CORS, 'content-type': 'application/json', 'retry-after': '2', 'access-control-expose-headers': 'Retry-After'}, body='{"error":"Free limit reached"}')
        route.fulfill(status=200, headers={**CORS, 'content-type': 'image/png'}, body=open(ROOT + '/icon-192.png', 'rb').read())
    ctx.route('https://image.pollinations.ai/**', anon)
    pg.evaluate("localStorage.setItem('mouns.settings','{}')"); pg.reload(); pg.wait_for_selector('.hello')
    pg.click('#bPlus'); pg.click('#plusSheet [data-m=image]'); pg.fill('#inp', 'un fennec'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_selector('.msg.m .body >> text=Je patiente', timeout=8000)
    pg.wait_for_selector('.msg.m .media img', timeout=15000)
    assert len(icap) == 2 and pg.get_attribute('.msg.m .media img', 'src').startswith('data:image/')
    # 2.13 : Google surchargé (503 sur tous les modèles) -> MOUNS passe tout seul au cerveau suivant
    g503 = []
    def gbusy(route):
        g503.append(route.request.url)
        route.fulfill(status=503, headers={**CORS, 'content-type': 'application/json'}, body='{"error":{"message":"This model is currently experiencing high demand."}}')
    def free3(route):
        if route.request.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        route.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body='data: ' + json.dumps({"choices": [{"delta": {"content": "Réponse de secours"}}]}) + '\n\ndata: [DONE]\n\n')
    ctx.unroute('https://generativelanguage.googleapis.com/**'); ctx.route('https://generativelanguage.googleapis.com/**', gbusy)
    ctx.unroute('https://text.pollinations.ai/**'); ctx.route('https://text.pollinations.ai/**', free3)
    pg.evaluate("localStorage.setItem('mouns.settings', JSON.stringify({key:'TEST',web:false}))"); pg.reload(); pg.wait_for_selector('.hello')
    pg.fill('#inp', 'Bonjour'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend'); pg.wait_for_selector('.msg.m .mact', timeout=15000)
    body = pg.inner_text('.msg.m .body')
    assert 'Réponse de secours' in body and 'réponse via Gratuit' in body and len(g503) >= 2 and '503' not in body, body
    # 2.14 : serveur MOUNS configuré -> Génie, images et voix pour tout le monde, sans clé ni connexion
    scap = []
    def srvmock(route):
        r = route.request
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        scap.append((r.url, r.headers.get('authorization'), r.post_data))
        if '/v1/chat/completions' in r.url:
            return route.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body='data: ' + json.dumps({"choices": [{"delta": {"content": "Via le serveur MOUNS"}}]}) + '\n\ndata: [DONE]\n\n')
        if '/v1/audio/speech' in r.url:
            return route.fulfill(status=200, headers={**CORS, 'content-type': 'audio/mpeg'}, body=b'ID3' + bytes(64))
        return route.fulfill(status=200, headers={**CORS, 'content-type': 'image/png'}, body=open(ROOT + '/icon-192.png', 'rb').read())
    ctx.route('https://mouns-test.workers.dev/**', srvmock)
    pg.evaluate("localStorage.setItem('mouns.settings', JSON.stringify({server:'https://mouns-test.workers.dev'}))"); pg.reload(); pg.wait_for_selector('.hello')
    assert pg.inner_text('#modeTxt') == 'Génie' and pg.locator('#hSetup').count() == 0
    pg.fill('#inp', 'Bonjour'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend'); pg.wait_for_selector('.msg.m .mact', timeout=8000)
    assert 'Via le serveur MOUNS' in pg.inner_text('.msg.m .body') and scap[-1][0].endswith('/v1/chat/completions') and scap[-1][1] is None
    pg.click('#bPlus'); pg.click('#plusSheet [data-m=image]'); pg.fill('#inp', 'un fennec'); pg.dispatch_event('#inp', 'input'); pg.click('#bSend')
    pg.wait_for_selector('.msg.m:last-child .media img', timeout=10000)
    assert any('/image/' in u for u, _, _ in scap) and pg.get_attribute('.msg.m:last-child .media img', 'src').startswith('data:image/')
    pg.click('#bMenu'); pg.click('#bSet'); pg.wait_for_selector('#setSheet.open')
    assert 'serveur MOUNS' in pg.inner_text('#polInfo')
    pg.click('#bVoiceTest'); pg.wait_for_timeout(800)
    assert any(u.endswith('/v1/audio/speech') and a is None for u, a, _ in scap)
    pg.keyboard.press('Escape')
    # 2.15 : sans aucun réglage, l'appli passe d'office par le vrai serveur MOUNS
    ctx2 = b.new_context(viewport={'width': 360, 'height': 760})
    if PK: ctx2.route('https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js', lambda r: r.fulfill(path=PK + '/marked-12.0.2/package/marked.min.js', content_type='application/javascript'))
    if PK: ctx2.route('https://cdn.jsdelivr.net/npm/dompurify@3.1.6/dist/purify.min.js', lambda r: r.fulfill(path=PK + '/dompurify-3.1.6/package/dist/purify.min.js', content_type='application/javascript'))
    ctx2.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
    scap.clear(); ctx2.route('https://mouns.tupacshadow01.workers.dev/**', srvmock)
    p2 = ctx2.new_page(); p2.goto('http://localhost:8123/'); p2.wait_for_selector('.hello')
    assert p2.inner_text('#modeTxt') == 'Génie' and p2.locator('#hSetup').count() == 0
    p2.fill('#inp', 'Bonjour'); p2.dispatch_event('#inp', 'input'); p2.click('#bSend'); p2.wait_for_selector('.msg.m .mact', timeout=8000)
    assert 'Via le serveur MOUNS' in p2.inner_text('.msg.m .body') and scap and scap[-1][0] == 'https://mouns.tupacshadow01.workers.dev/v1/chat/completions' and scap[-1][1] is None
    # 2.15 : « Quel temps fait-il… en ce moment » déclenche la recherche ; et si un cerveau répond
    # qu'il n'a pas accès à internet, MOUNS fait la recherche lui-même et remplace ce refus.
    s2 = []
    def srv2(route):
        r = route.request
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        bd = json.loads(r.post_data); s2.append(bd)
        if bd.get('tools'):
            return route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"choices": [{"message": {"role": "assistant", "content": "Trouvé : il fait 12 °C à Avignon."}}]}))
        return route.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body='data: ' + json.dumps({"choices": [{"delta": {"content": "Je n’ai pas accès à internet en temps réel, vérifie sur le site officiel."}}]}) + '\n\ndata: [DONE]\n\n')
    ctx2.unroute('https://mouns.tupacshadow01.workers.dev/**'); ctx2.route('https://mouns.tupacshadow01.workers.dev/**', srv2)
    p2.click('#bNew2')
    p2.fill('#inp', 'Quel temps fait-il à Avignon en ce moment ?'); p2.dispatch_event('#inp', 'input'); p2.click('#bSend'); p2.wait_for_selector('.msg.m .mact', timeout=8000)
    assert 'il fait 12 °C' in p2.inner_text('.msg.m .body') and s2[0].get('tools'), s2
    p2.click('#bNew2'); n0 = len(s2)
    p2.fill('#inp', 'Parle-moi de la Fête des Lumières de Lyon'); p2.dispatch_event('#inp', 'input'); p2.click('#bSend'); p2.wait_for_selector('.msg.m .mact', timeout=8000)
    body = p2.inner_text('.msg.m .body')
    assert 'il fait 12 °C' in body and 'accès' not in body and not s2[n0].get('tools') and s2[n0 + 1].get('tools'), body
    assert all(x.get('max_tokens') for x in s2), s2
    # 2.15 : solde Pollinations trop bas (refus renvoyé comme une réponse) -> jamais affiché, MOUNS passe au gratuit
    BROKE = "This request needs about $0.2101 available. That is more than your balance. Complete a Quest or top up."
    s3, f3 = [], []
    def srv3(route):
        r = route.request
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        bd = json.loads(r.post_data); s3.append(bd)
        if bd.get('stream'):
            return route.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body='data: ' + json.dumps({"choices": [{"delta": {"content": BROKE}}]}) + '\n\ndata: [DONE]\n\n')
        return route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"choices": [{"message": {"role": "assistant", "content": BROKE}}]}))
    def free4(route):
        r = route.request
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        bd = json.loads(r.post_data); f3.append(bd)
        if bd.get('stream'):
            return route.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body='data: ' + json.dumps({"choices": [{"delta": {"content": "Réponse du mode gratuit."}}]}) + '\n\ndata: [DONE]\n\n')
        return route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"choices": [{"message": {"role": "assistant", "content": "Météo trouvée par le mode gratuit."}}]}))
    ctx2.unroute('https://mouns.tupacshadow01.workers.dev/**'); ctx2.route('https://mouns.tupacshadow01.workers.dev/**', srv3)
    ctx2.route('https://text.pollinations.ai/**', free4)
    p2.click('#bNew2')
    p2.fill('#inp', 'Bonjour'); p2.dispatch_event('#inp', 'input'); p2.click('#bSend'); p2.wait_for_selector('.msg.m .mact', timeout=10000)
    body = p2.inner_text('.msg.m')
    assert 'Réponse du mode gratuit' in body and 'This request' not in body and 'balance' not in body, body
    assert len([x for x in s3 if x.get('stream')]) == 3 and all(x.get('max_tokens') for x in s3), s3
    p2.click('#bNew2')
    p2.fill('#inp', 'Quel temps fait-il à Avignon en ce moment ?'); p2.dispatch_event('#inp', 'input'); p2.click('#bSend'); p2.wait_for_selector('.msg.m .mact', timeout=10000)
    body = p2.inner_text('.msg.m')
    assert 'Météo trouvée par le mode gratuit' in body and 'This request' not in body and f3[-1].get('tools'), body
    # 2.15 : vraies photos. « Génère une image de 2pac » -> les vraies photos (Wikipédia / Commons), jamais un faux ;
    # « un fennec mignon » -> création ; « montre-moi le Palais des Papes » en discussion -> outil photos + galerie.
    s4, wcap = [], []
    def srv4(route):
        r = route.request
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        if '/image/' in r.url:
            s4.append(('image', r.url))
            return route.fulfill(status=200, headers={**CORS, 'content-type': 'image/png'}, body=open(ROOT + '/icon-192.png', 'rb').read())
        bd = json.loads(r.post_data); s4.append(('chat', bd)); txt = json.dumps(bd['messages'], ensure_ascii=False)
        def ok(msg):
            return route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"choices": [{"message": msg}]}))
        if bd.get('stream'):
            return route.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body='data: ' + json.dumps({"choices": [{"delta": {"content": "ok"}}]}) + '\n\ndata: [DONE]\n\n')
        if "Demande d'image" in txt:
            dem = re.search(r"Demande d'image : « (.*?) »", txt).group(1)
            plan = {"reel": True, "sujet": "Tupac Shakur", "personne": True, "prompt": "portrait"} if '2pac' in dem else {"reel": True, "sujet": "Tour Introuvable", "personne": False, "prompt": "tower"} if 'Introuvable' in dem else {"reel": False, "sujet": "", "personne": False, "prompt": "A cute fennec fox, ultra detailed"}
            return ok({"role": "assistant", "content": json.dumps(plan)})
        if bd.get('tools'):
            if not [m for m in bd['messages'] if m['role'] == 'tool']:
                return ok({"role": "assistant", "content": "", "tool_calls": [{"id": "p1", "type": "function", "function": {"name": "photos", "arguments": json.dumps({"sujet": "Palais des Papes"})}}]})
            return ok({"role": "assistant", "content": "Voici le Palais des Papes, à Avignon."})
        return ok({"role": "assistant", "content": "ok"})
    def FI(title, mime='image/jpeg', w=600, h=800):
        return {"title": title, "imageinfo": [{"mime": mime, "width": w, "height": h, "url": "https://upload.wikimedia.org/o/" + title[5:], "thumburl": "https://upload.wikimedia.org/t/" + title[5:].replace(' ', '_'), "descriptionurl": "https://commons.wikimedia.org/wiki/" + title.replace(' ', '_'), "extmetadata": {"Artist": {"value": "<a href='#'>Photographe</a>"}, "LicenseShortName": {"value": "CC BY-SA 4.0"}}}]}
    def wiki(route):
        u = route.request.url; wcap.append(u); tup = 'Tupac' in u or '2pac' in u.lower()
        if 'Introuvable' in u:
            pages = []
        elif 'commons.wikimedia.org' in u:
            pages = [FI("File:Tupac graffiti Rio de janeiro.jpg"), FI("File:2020-06-02-MarinCity-Protest 126.jpg"), FI("File:Tupac Shakur Part 1 of 1.pdf", 'application/pdf')] if tup else [FI("File:Avignon Palais des Papes vu du Rhône.jpg")]
        elif 'generator=search' in u:
            pages = [{"title": "Tupac Shakur" if tup else "Palais des Papes", "pageimage": "Tupac_Shakur_1988_Yearbook.jpg" if tup else "Palais_des_Papes_Avignon.jpg"}]
        else:
            pages = [FI("File:Tupac Shakur 1988 Yearbook.jpg" if tup else "File:Palais des Papes Avignon.jpg", w=287, h=453)]
        route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"query": {"pages": {str(i): {**p, "index": i} for i, p in enumerate(pages)}}}))
    ctx2.unroute('https://mouns.tupacshadow01.workers.dev/**'); ctx2.route('https://mouns.tupacshadow01.workers.dev/**', srv4)
    for host in ['fr.wikipedia.org', 'en.wikipedia.org', 'commons.wikimedia.org']:
        ctx2.route('https://' + host + '/w/api.php**', wiki)
    def ov(route):
        u = route.request.url; wcap.append(u)
        res = [] if 'Introuvable' in u else [{"title": "Tupac mural, Venice Beach", "creator": "Jane", "license": "by", "license_version": "2.0", "thumbnail": "https://api.openverse.org/v1/images/a/thumb/", "foreign_landing_url": "https://www.flickr.com/photos/x/1"}, {"title": "Sunset", "creator": "X", "license": "cc0", "thumbnail": "https://api.openverse.org/v1/images/b/thumb/", "foreign_landing_url": "https://www.flickr.com/photos/x/2"}] if 'Tupac' in u or '2pac' in u.lower() else [{"title": "Avignon Palais des Papes vu du Rhône", "creator": "Y", "license": "by-sa", "license_version": "3.0", "thumbnail": "https://api.openverse.org/v1/images/c/thumb/", "foreign_landing_url": "https://commons.wikimedia.org/w/index.php?curid=1"}]
        route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"result_count": len(res), "results": res}))
    ctx2.route('https://api.openverse.org/v1/images/?**', ov)
    ctx2.route('https://api.openverse.org/v1/images/*/thumb/', lambda r: r.fulfill(status=200, content_type='image/png', body=open(ROOT + '/icon-192.png', 'rb').read()))
    ctx2.route('https://upload.wikimedia.org/**', lambda r: r.fulfill(status=200, content_type='image/png', body=open(ROOT + '/icon-192.png', 'rb').read()))
    p2.click('#bNew2')
    p2.fill('#inp', 'Génère une image de 2pac shakur'); p2.dispatch_event('#inp', 'input'); p2.click('#bSend'); p2.wait_for_selector('.msg.m .mact', timeout=10000)
    assert p2.inner_text('.msg.u .tag') == 'Image', p2.inner_text('.msg.u')
    figs = p2.locator('.msg.m .pics figure'); body = p2.inner_text('.msg.m .body')
    assert figs.count() == 3 and 'Tupac Shakur : de vraies photos' in body and 'Photographe · CC BY-SA 4.0' in p2.inner_text('.msg.m .pics') and 'Jane · CC BY 2.0' in p2.inner_text('.msg.m .pics'), body
    assert 'tbm=isch&q=Tupac%20Shakur' in p2.get_attribute('.msg.m .body a[href*="google.com"]', 'href') and not [x for x in s4 if x[0] == 'image'], s4
    p2.click('.msg.m .pics img >> nth=0'); p2.wait_for_selector('#viewer.open', timeout=3000); p2.keyboard.press('Escape')
    p2.click('#bNew2')
    p2.fill('#inp', "Génère une image d'un fennec mignon"); p2.dispatch_event('#inp', 'input'); p2.click('#bSend'); p2.wait_for_selector('.msg.m .media img', timeout=10000)
    im = [x[1] for x in s4 if x[0] == 'image']
    assert im and 'z-image-turbo' in im[-1] and 'A%20cute%20fennec' in im[-1] and p2.locator('.msg.m .pics').count() == 0, im
    p2.click('#bNew2')
    p2.fill('#inp', 'Montre-moi le Palais des Papes'); p2.dispatch_event('#inp', 'input')
    p2.click('#bSend'); p2.wait_for_selector('.msg.m .mact', timeout=10000)
    assert p2.locator('.msg.m .pics figure').count() == 2 and 'Voici le Palais des Papes' in p2.inner_text('.msg.m .body') and p2.inner_text('.msg.u .bub').find('Image') == -1
    assert any('commons.wikimedia.org' in u for u in wcap) and any('fr.wikipedia.org' in u and 'pageimages' in u for u in wcap)
    p2.click('#bNew2'); n5 = len([x for x in s4 if x[0] == 'image'])
    p2.fill('#inp', 'Trouve-moi des photos de la Tour Introuvable'); p2.dispatch_event('#inp', 'input'); p2.click('#bSend'); p2.wait_for_selector('.msg.m .mact', timeout=10000)
    body = p2.inner_text('.msg.m .body')
    assert "pas trouvé de photo libre de droits à afficher ici pour Tour Introuvable" in body and len([x for x in s4 if x[0] == 'image']) == n5 and p2.locator('.msg.m .media img').count() == 0, body
    p2.reload(); p2.wait_for_selector('.hello'); p2.click('#bMenu'); p2.click('#hist [data-id]:has-text("Palais")')
    p2.wait_for_selector('.msg.m .pics figure', timeout=5000)  # la galerie est gardée dans l'historique
    assert p2.locator('.msg.m .pics figure').count() == 2
    ctx2.close()
    b.close()
srv.terminate()
print('ERRORS:', errs or 'none')
print('ALL CHECKS PASSED')
