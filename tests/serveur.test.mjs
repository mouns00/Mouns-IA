// Vérifie le serveur MOUNS Push sans réseau : node tests/serveur.test.mjs
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../serveur/mouns-push.js', import.meta.url), 'utf8');
const { default: W } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const O = 'https://mouns00.github.io', sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
let ko = 0; const ok = (n, x) => { if (!x) ko++; console.log((x ? '✓ ' : '✗ ') + n); };
const kv = () => { const m = new Map(); return { m, get: async (k, t) => { const v = m.get(k); return v === undefined ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => void m.set(k, v), delete: async k => void m.delete(k), list: async ({ prefix, limit = 1000 }) => ({ keys: [...m.keys()].filter(k => k.startsWith(prefix)).sort().slice(0, limit).map(name => ({ name })), list_complete: true }) }; };
let appels = [], repond = () => new Response('{}', { status: 500 });
globalThis.fetch = async (u, o = {}) => { appels.push({ u: String(u), o }); return repond(String(u), o); };
let ip = 0; const req = (p, body, o = {}) => W.fetch(new Request('https://x' + p, { method: 'POST', headers: { Origin: O, 'CF-Connecting-IP': 'ip' + ip++, ...(o.h || {}) }, body: body instanceof FormData ? body : JSON.stringify(body) }), o.env);
const base = () => ({ KV: kv(), GROQ_KEY: 'g' });

// signalements
let env = { ...base(), CREA_H: await sha('CODE') };
ok('signaler : accepté', (await req('/signaler', { type: 'réponse de MOUNS', raison: 'Faux', txt: 'premier' }, { env })).status === 200);
await new Promise(r => setTimeout(r, 5));
await req('/signaler', { type: 'utilisateur', raison: 'Haine', txt: 'second' }, { env });
ok('signaler : refusé si vide', (await req('/signaler', { type: 'x' }, { env })).status === 400);
ok('signalements : refusés sans le bon code', (await req('/signalements', { code: 'faux' }, { env })).status === 403);
const l = (await (await req('/signalements', { code: 'CODE' }, { env })).json()).l;
ok('signalements : les plus récents d’abord', l.length === 2 && l[0].txt === 'second' && l[1].txt === 'premier');
ok('autre site refusé', (await W.fetch(new Request('https://x/signaler', { method: 'POST', headers: { Origin: 'https://pirate.example' }, body: '{}' }), env)).status === 403);

// dictée dans la langue choisie
env = base(); repond = () => new Response('{"text":"hello"}'); appels = [];
const fd = l => { const f = new FormData(); f.append('file', new Blob(['abc'], { type: 'audio/webm' }), 'v.webm'); if (l) f.append('lang', l); return f; };
ok('dictée : texte rendu', (await (await req('/stt', fd('en'), { env })).json()).text === 'hello');
ok('dictée : langue transmise', appels[0].o.body.get('language') === 'en');
appels = []; await req('/stt', fd(), { env }); ok('dictée : français par défaut', appels[0].o.body.get('language') === 'fr');

// vision : Groq plein, Cloudflare prend le relais
let ai = [];
env = { ...base(), AI: { run: async (m, x) => { ai.push([m, x]); return { response: { magasin: 'Carrefour', total: 20.59 } }; } } };
repond = u => u.endsWith('/models') ? new Response('{"data":[]}') : new Response('{"error":{"message":"quota"}}', { status: 429 });
const v = await (await req('/vision', { images: ['data:image/jpeg;base64,AAAA'], prompt: 'lis' }, { env })).json();
ok('vision : relais Cloudflare', v.secours === 1 && JSON.parse(v.text).magasin === 'Carrefour' && ai[0][1].messages[0].content[1].image_url.url.startsWith('data:image/jpeg'));
ok('vision : rien sans image', (await req('/vision', { images: ['http://x/y.jpg'] }, { env })).status === 400);

// discussion : demande trop longue pour Groq → Mistral, puis Cloudflare
env = { ...base(), MISTRAL_KEY: 'm' }; appels = [];
repond = u => u.includes('groq') ? new Response('{}', { status: 413 }) : new Response('{"choices":[{"message":{"content":"par Mistral"}}]}');
ok('chat : 413 → Mistral', (await (await req('/chat', { messages: [{ role: 'user', content: 'x' }] }, { env })).json()).choices[0].message.content === 'par Mistral');
ai = []; env = { ...base(), AI: { run: async (m, x) => { ai.push(x); return { response: 'par Cloudflare' }; } } }; repond = () => new Response('{}', { status: 429 });
ok('chat : 429 → Cloudflare, réponse longue permise', (await (await req('/chat', { max_tokens: 6000, messages: [{ role: 'user', content: 'x' }] }, { env })).json()).choices[0].message.content === 'par Cloudflare' && ai[0].max_tokens === 6000);

// alarmes et rappels
env = base(); const sub = { endpoint: 'https://push.example/1', keys: { p256dh: 'a', auth: 'b' } }, at = Math.ceil((Date.now() + 3600e3) / 60e3) * 60e3;
ok('alarme : enregistrée à la minute', (await (await req('/alarme', { sub, id: 'al1', at }, { env })).json()).at === at && env.KV.m.has('al:' + at / 60e3));
await req('/alarme', { sub, id: 'al1', at, del: 1 }, { env }); ok('alarme : supprimée', !env.KV.m.has('al:' + at / 60e3));
ok('rappels : même alarme plusieurs jours', (await req('/rappels', { sub, list: [1, 2, 3].map(d => ({ id: 'al1', at: at + d * 864e5 })) }, { env })).status === 200 && JSON.parse([...env.KV.m.values()][0]).l.length === 3);

// recherche : jamais de texte inventé quand rien n'est trouvé
repond = () => new Response('', { status: 503 });
const w = await W.fetch(new Request('https://x/web?q=test', { headers: { Origin: O, 'CF-Connecting-IP': 'z' } }), env);
ok('recherche vide : liste vide, rien d’inventé', (await w.json()).items.length === 0);
// lecture d'une page
env = base(); repond = () => new Response('<html><head><title>Fiche &amp; prix</title><script>var x="menu"</script></head><body><nav>Accueil Menu</nav><main><h1>Passeport</h1><p>Le prix est de 86&nbsp;&euro; pour un adulte.</p><ul><li>Photo</li><li>Justificatif</li></ul>' + '<p>' + 'texte '.repeat(300) + '</p></main><footer>Mentions</footer></body></html>', { headers: { 'content-type': 'text/html; charset=utf-8' } });
const lit = u => W.fetch(new Request('https://x/lire?u=' + encodeURIComponent(u), { headers: { Origin: O, 'CF-Connecting-IP': 'lit' } }), env), pg = await (await lit('https://exemple.fr/fiche')).json();
ok('lire : titre et texte utiles', pg.titre === 'Fiche & prix' && pg.texte.startsWith('Passeport\nLe prix est de 86 € pour un adulte.\nPhoto\nJustificatif') && !/Menu|Mentions|var x/.test(pg.texte));
ok('lire : adresse invalide refusée', (await lit('ftp://x.fr')).status === 400 && (await lit('http://localhost/')).status === 400);
repond = () => new Response('%PDF', { headers: { 'content-type': 'application/pdf' } }); ok('lire : pas une page', (await lit('https://exemple.fr/a.pdf')).status === 502);
// anti-abus
let st; for (let i = 0; i < 7; i++) st = (await W.fetch(new Request('https://x/signaler', { method: 'POST', headers: { Origin: O, 'CF-Connecting-IP': 'meme' }, body: JSON.stringify({ txt: 'a' }) }), env)).status;
ok('anti-abus : 5 signalements par minute', st === 429);
console.log(ko ? ko + ' erreur(s)' : '✓ serveur : tout est bon'); process.exit(ko ? 1 : 0);
