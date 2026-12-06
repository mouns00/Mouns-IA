# Tests détaillés de Papio : lecture de photo (Pollinations, Google, sans clé), formats de date,
# PDF, fichiers trop lourds, ajout / modification / suppression, pastilles, alerte d'accueil,
# rappel à l'ouverture, fichier agenda (.ics), boutons Renouveler / Garantie / Résilier, export.
import json, os, subprocess, sys, time, datetime
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PK = os.environ.get('MOUNS_PKG', '')
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
TODAY = datetime.date.today()
D = lambda n: (TODAY + datetime.timedelta(days=n)).isoformat()
FR = lambda n: (TODAY + datetime.timedelta(days=n)).strftime('%d/%m/%Y')

pol_answers, pol_bodies, gem_answers, gem_bodies = [], [], [], []
def pol(route):
    r = route.request
    if r.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS)
    bd = json.loads(r.post_data); pol_bodies.append(bd)
    if bd.get('stream'):
        return route.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body='data: ' + json.dumps({"choices": [{"delta": {"content": "Voici comment faire."}}]}) + '\n\ndata: [DONE]\n\n')
    txt = pol_answers.pop(0) if pol_answers else 'Voici comment faire.'
    route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"choices": [{"message": {"content": txt}}]}))
def gem(route):
    r = route.request
    if r.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS)
    gem_bodies.append(json.loads(r.post_data))
    txt = gem_answers.pop(0) if gem_answers else '{}'
    route.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({"candidates": [{"content": {"parts": [{"text": txt}]}}]}))

srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8127', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
errs = []
ok = lambda name: print('  ok :', name)
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 360, 'height': 760}, accept_downloads=True)
    ctx.add_init_script("window.MOUNS_NO_SERVER=1")
    ctx.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
    if PK:
        ctx.route('https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js', lambda r: r.fulfill(path=PK + '/marked-12.0.2/package/marked.min.js', content_type='application/javascript'))
        ctx.route('https://cdn.jsdelivr.net/npm/dompurify@3.1.6/dist/purify.min.js', lambda r: r.fulfill(path=PK + '/dompurify-3.1.6/package/dist/purify.min.js', content_type='application/javascript'))
    ctx.route('https://gen.pollinations.ai/v1/chat/completions', pol)
    ctx.route('https://generativelanguage.googleapis.com/**', gem)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))

    def setup(settings, papio=None, seen=True):
        pg.goto('http://localhost:8127/'); pg.wait_for_selector('.hello')
        pg.evaluate("([s,p,seen])=>{localStorage.clear();localStorage.setItem('mouns.settings',JSON.stringify(s));if(p)localStorage.setItem('mouns.papio',JSON.stringify(p));if(seen)localStorage.setItem('mouns.papSeen',JSON.stringify(seen))}", [settings, papio, (datetime.date.today().strftime('%Y-%m-%d') if seen else None)])
        pg.reload(); pg.wait_for_selector('.hello')
    def open_papio():
        pg.click('#bMenu'); pg.click('#bPapio'); pg.wait_for_selector('#papio.open #pPhoto')
    def stored():
        return json.loads(pg.evaluate("localStorage.getItem('mouns.papio')") or '[]')

    # 1. Photo lue par le Génie (Pollinations), date au format français
    setup({'pol': 'sk_T'}); open_papio()
    pol_answers.append('Voici : ' + json.dumps({"nom": "Passeport de Mounir", "type": "passport", "date_fin": FR(45), "note": "À renouveler en mairie."}))
    pg.set_input_files('#pFile', ROOT + '/icon-192.png'); pg.wait_for_selector('#pSave', timeout=8000)
    assert pg.input_value('#pName') == 'Passeport de Mounir' and pg.input_value('#pKind') == 'passport' and pg.input_value('#pDate') == D(45)
    assert pg.input_value('#pNote') == 'À renouveler en mairie.' and 'Vérifie surtout la date' in pg.inner_text('#pBody')
    bd = pol_bodies[-1]; c = bd['messages'][0]['content']
    assert bd['model'] == 'openai/gpt-6.2-sol' and c[1]['type'] == 'image_url' and c[1]['image_url']['url'].startswith('data:image/jpeg;base64,')
    assert 'Ne recopie jamais un numéro de pièce' in c[0]['text']
    pg.click('#pSave'); pg.wait_for_selector('.pap')
    assert 'Dans 45 j' in pg.inner_text('.pap .pc') and len(stored()) == 1
    ok('photo lue par le Génie, date 20/01/2027 → 2027-01-20, aucune donnée sensible demandée')

    # 2. Photo lue par Google (sans Pollinations)
    setup({'key': 'TEST'}); open_papio()
    gem_answers.append(json.dumps({"nom": "Assurance auto MAAF", "type": "insurance", "date_fin": D(200), "note": "Contrat 123"}))
    pg.set_input_files('#pFile', ROOT + '/icon-192.png'); pg.wait_for_selector('#pSave', timeout=8000)
    assert pg.input_value('#pKind') == 'insurance' and pg.input_value('#pDate') == D(200)
    gb = gem_bodies[-1]
    assert gb['generationConfig']['responseMimeType'] == 'application/json' and gb['contents'][0]['parts'][1]['inline_data']['mime_type'] == 'image/jpeg'
    ok('photo lue par Google (réponse JSON demandée)')

    # 3. Sans aucune clé : formulaire à la main, avec l'explication
    setup({}); open_papio()
    pg.set_input_files('#pFile', ROOT + '/icon-192.png'); pg.wait_for_selector('#pSave', timeout=8000)
    t = pg.inner_text('#pBody')
    assert 'Lecture automatique impossible' in t and 'Pollinations' in t and pg.input_value('#pName') == ''
    ok('sans clé : formulaire à la main avec explication')

    # 4. Date impossible (31/02) et réponse illisible
    setup({'pol': 'sk_T'}); open_papio()
    pol_answers.append(json.dumps({"nom": "Carte d'identité", "type": "id", "date_fin": "31/02/2027"}))
    pg.set_input_files('#pFile', ROOT + '/icon-192.png'); pg.wait_for_selector('#pSave', timeout=8000)
    assert pg.input_value('#pDate') == '' and pg.input_value('#pKind') == 'id'
    pg.click('#pNo')
    pol_answers.append('Désolé, je ne vois rien.')
    pg.set_input_files('#pFile', ROOT + '/icon-192.png'); pg.wait_for_selector('#pSave', timeout=8000)
    assert 'Lecture automatique impossible' in pg.inner_text('#pBody')
    pg.click('#pNo')
    pol_answers.append(json.dumps({"nom": "Ticket Darty", "type": "warranty", "date_fin": "5.3.2028", "note": ""}))
    pg.set_input_files('#pFile', ROOT + '/icon-192.png'); pg.wait_for_selector('#pSave', timeout=8000)
    assert pg.input_value('#pDate') == '2028-03-05' and pg.input_value('#pKind') == 'warranty'
    pg.click('#pNo')
    ok('31/02 refusé, réponse illisible gérée, format 5.3.2028 compris')

    # 5. PDF envoyé tel quel, fichier trop lourd refusé
    pdf = '/tmp/papio-test.pdf'
    open(pdf, 'wb').write(b'%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n')
    pol_answers.append(json.dumps({"nom": "Contrat mutuelle", "type": "insurance", "date_fin": D(300)}))
    pg.set_input_files('#pFile', pdf); pg.wait_for_selector('#pSave', timeout=8000)
    part = pol_bodies[-1]['messages'][0]['content'][1]
    assert part['type'] == 'file' and part['file']['file_data'].startswith('data:application/pdf;base64,')
    pg.click('#pNo')
    pg.set_input_files('#pFile', files=[{'name': 'gros.pdf', 'mimeType': 'application/pdf', 'buffer': b'0' * 21_000_000}])
    pg.wait_for_timeout(300)
    assert 'trop lourd' in pg.inner_text('#status')
    ok('PDF lu, fichier de plus de 20 Mo refusé')

    # 6. Ajout à la main : nom obligatoire, puis enregistrement
    pg.click('#pHand'); pg.click('#pSave'); pg.wait_for_timeout(200)
    assert 'Donne un nom' in pg.inner_text('#status') and stored() == []
    pg.fill('#pName', 'Permis de conduire'); pg.select_option('#pKind', 'permit'); pg.fill('#pDate', D(400)); pg.click('#pSave'); pg.wait_for_selector('.pap')
    assert stored()[0]['kind'] == 'permit' and 'Valable' in pg.inner_text('.pap .pc')
    ok('ajout à la main, nom obligatoire')

    # 7. Pastilles, tri, alerte d'accueil et rappel à l'ouverture (une fois par jour)
    papers = [
        {"id": "a", "name": "Passeport", "kind": "passport", "date": D(-3), "note": ""},
        {"id": "b", "name": "Abonnement salle", "kind": "sub", "date": D(0), "note": ""},
        {"id": "c", "name": "Assurance auto, contrat; 2027 — très long nom pour tester le pliage des lignes du fichier agenda", "kind": "insurance", "date": D(30), "note": "Contrat n° 123, appeler l'agence"},
        {"id": "d", "name": "Lave-linge Bosch", "kind": "warranty", "date": D(100), "note": ""},
        {"id": "e", "name": "Carte vitale", "kind": "other", "date": "", "note": ""}]
    setup({}, papers, seen=False)
    pg.wait_for_timeout(1500)
    st = pg.inner_text('#status')
    assert '📁 Papio : Passeport a expiré' in st and '2 autres' in st, st
    assert '3 papiers à renouveler' in pg.inner_text('#hPapio')
    pg.reload(); pg.wait_for_selector('.hello'); pg.wait_for_timeout(1500)
    assert 'Papio' not in pg.inner_text('#status'), 'le rappel ne doit sortir qu une fois par jour'
    pg.click('#hPapio'); pg.wait_for_selector('#papio.open .pap')
    chips = pg.locator('.pap .pc').all_inner_texts()
    assert chips[0].startswith('Expiré le') and chips[1].startswith("Aujourd'hui") and chips[2].startswith('Dans 30 j') and chips[3].startswith('Valable') and chips[4] == 'Sans date', chips
    assert pg.locator('.pap').nth(4).locator('[data-ics]').count() == 0, 'pas de rappel sans date'
    ok('pastilles (expiré, aujourd’hui, 30 j, valable, sans date), tri, alerte, rappel une fois par jour')

    # 8. Fichier agenda d'un papier : structure, alertes, caractères spéciaux, lignes pliées
    with pg.expect_download() as dl:
        pg.locator('.pap', has_text='Assurance auto').locator('[data-ics]').click()
    ics = open(dl.value.path(), 'rb').read().decode('utf-8')
    lines = ics.split('\r\n')
    assert ics.startswith('BEGIN:VCALENDAR\r\nVERSION:2.0') and ics.rstrip().endswith('END:VCALENDAR') and ics.count('BEGIN:VEVENT') == 1
    day = TODAY + datetime.timedelta(days=30)
    assert 'DTSTART;VALUE=DATE:' + day.strftime('%Y%m%d') in ics and 'DTEND;VALUE=DATE:' + (day + datetime.timedelta(days=1)).strftime('%Y%m%d') in ics
    assert ics.count('BEGIN:VALARM') == 2 and 'TRIGGER:-P60D' in ics and 'TRIGGER:-P14D' in ics
    unfolded = ics.replace('\r\n ', '')
    assert 'SUMMARY:Papio : fin de Assurance auto\\, contrat\\; 2027' in unfolded and 'Contrat n° 123\\, appeler' in unfolded
    assert all(len(l.encode('utf-8')) <= 75 for l in lines), max(len(l.encode('utf-8')) for l in lines)
    with pg.expect_download() as dl:
        pg.click('#pAll')
    assert open(dl.value.path(), encoding='utf-8').read().count('BEGIN:VEVENT') == 4
    ok('fichier agenda conforme (alertes 2 mois et 2 semaines, échappement, lignes ≤ 75 octets), « tous les rappels » = 4')

    # 9. Boutons adaptés au type de papier
    labels = {pg.locator('.pap').nth(i).locator('b').inner_text(): pg.locator('.pap').nth(i).locator('[data-renew]').inner_text() for i in range(4)}
    assert labels['🛂 Passeport'] == 'Renouveler' and labels['🔁 Abonnement salle'] == 'Résilier' and labels['🧾 Lave-linge Bosch'] == 'Garantie', labels
    ok('Renouveler / Résilier / Garantie selon le type')

    # 10. Modification, suppression annulée puis confirmée
    pg.locator('.pap', has_text='Lave-linge').locator('[data-ed]').click()
    pg.fill('#pDate', D(10)); pg.click('#pSave'); pg.wait_for_timeout(200)
    assert any(x['id'] == 'd' and x['date'] == D(10) for x in stored())
    pg.locator('.pap', has_text='Lave-linge').locator('[data-ed]').click()
    pg.once('dialog', lambda d: d.dismiss()); pg.click('#pDel'); pg.wait_for_timeout(200)
    assert any(x['id'] == 'd' for x in stored())
    pg.once('dialog', lambda d: d.accept()); pg.click('#pDel'); pg.wait_for_timeout(200)
    assert not any(x['id'] == 'd' for x in stored()) and pg.locator('.pap').count() == 4
    ok('modification, suppression annulée puis confirmée')

    # 11. Courrier : ouvre l'appareil photo / les fichiers avec la bonne demande
    with pg.expect_file_chooser() as fc:
        pg.click('#pMail')
    assert fc.value is not None
    pg.wait_for_timeout(400)
    assert pg.input_value('#inp').startswith('Explique-moi ce courrier simplement') and not pg.locator('#papio.open').count()
    ok('« Courrier » ouvre le choix de photo avec la bonne demande')

    # 12. Export des données : Papio compris
    pg.click('#bMenu'); pg.click('#bSet'); pg.wait_for_selector('#setSheet.open')
    with pg.expect_download() as dl:
        pg.click('#bExport')
    data = json.load(open(dl.value.path(), encoding='utf-8'))
    assert len(data['papio']) == 4 and 'key' not in data['settings']
    ok('export : 4 papiers, aucune clé')

    b.close()
srv.terminate()
print('ERREURS DE PAGE :', errs or 'aucune')
assert not errs
print('PAPIO : TOUS LES TESTS PASSENT')
