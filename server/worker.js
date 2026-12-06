// Serveur MOUNS (Cloudflare Worker) : relaie les demandes de l'appli vers Pollinations avec la clé de Mouns.
// La clé n'est jamais dans ce code : elle est rangée dans Cloudflare comme secret nommé POLLEN_KEY.
// Seuls les modèles gratuits utilisés par MOUNS sont acceptés, avec une limite par appareil.
const ORIGINS = ['https://mouns00.github.io'];
const API = 'https://gen.pollinations.ai';
const TEXT = new Set(['openai/gpt-6.2-sol', 'openai/gpt-5.6-sol', 'openai/gpt-5.4-nano', 'moonshotai/kimi-k3']);
const IMAGE = new Set(['black-forest-labs/flux.1.1-pro', 'black-forest-labs/flux.2-flex', 'tongyi-mai/z-image-turbo', 'microsoft/mai-image-2.6-flash']);
const VOICE = new Set(['microsoft/mai-voice-2.1', 'microsoft/mai-voice-2.1-flash']);
const PER_MINUTE = 30, MAX_BODY = 8_000_000;
const hits = new Map();

function headers(origin, extra = {}) {
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin', ...extra };
}
const json = (origin, status, data) => new Response(JSON.stringify(data), { status, headers: headers(origin, { 'Content-Type': 'application/json' }) });
function tooMany(ip) {
  const now = Date.now(), h = hits.get(ip) || { n: 0, t: now };
  if (now - h.t > 60_000) { h.n = 0; h.t = now; }
  h.n++; hits.set(ip, h);
  if (hits.size > 5000) hits.clear();
  return h.n > PER_MINUTE;
}
async function relay(origin, url, init, env) {
  const r = await fetch(url, { ...init, headers: { ...(init.headers || {}), Authorization: 'Bearer ' + env.POLLEN_KEY } });
  return new Response(r.body, { status: r.status, headers: headers(origin, { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream', 'Cache-Control': 'no-store' }) });
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = ORIGINS.includes(origin) || (env.EXTRA_ORIGIN && origin === env.EXTRA_ORIGIN);
    if (!allowed) return new Response('MOUNS : accès réservé à l’appli MOUNS.', { status: 403 });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: headers(origin) });
    if (!env.POLLEN_KEY) return json(origin, 503, { error: { message: 'Serveur MOUNS pas encore configuré (secret POLLEN_KEY manquant).' } });
    const u = new URL(req.url), ip = req.headers.get('CF-Connecting-IP') || 'inconnu';
    if (u.pathname === '/' || u.pathname === '/etat') return json(origin, 200, { ok: true, nom: 'MOUNS' });
    if (tooMany(ip)) return json(origin, 429, { error: { message: 'Trop de demandes : attends une minute.' } });

    if (req.method === 'POST' && u.pathname === '/v1/chat/completions') {
      if (+(req.headers.get('Content-Length') || 0) > MAX_BODY) return json(origin, 413, { error: { message: 'Demande trop lourde.' } });
      let b; try { b = await req.json(); } catch (e) { return json(origin, 400, { error: { message: 'Demande illisible.' } }); }
      if (!TEXT.has(b.model)) b.model = 'openai/gpt-6.2-sol';
      if (b.max_tokens > 8000) b.max_tokens = 8000;
      return relay(origin, API + '/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }, env);
    }
    if (req.method === 'POST' && u.pathname === '/v1/audio/speech') {
      let b; try { b = await req.json(); } catch (e) { return json(origin, 400, { error: { message: 'Demande illisible.' } }); }
      if (!VOICE.has(b.model)) b.model = 'microsoft/mai-voice-2.1';
      b.input = String(b.input || '').slice(0, 1200);
      return relay(origin, API + '/v1/audio/speech', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }, env);
    }
    if (req.method === 'GET' && u.pathname.startsWith('/image/')) {
      const q = new URLSearchParams(u.search);
      if (!IMAGE.has(q.get('model'))) q.set('model', 'black-forest-labs/flux.1.1-pro');
      for (const k of ['width', 'height']) if (+q.get(k) > 2048) q.set(k, '2048');
      return relay(origin, API + u.pathname + '?' + q, { method: 'GET' }, env);
    }
    return json(origin, 404, { error: { message: 'Adresse inconnue.' } });
  },
};
