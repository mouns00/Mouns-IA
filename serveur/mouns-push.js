// MOUNS Push : petit serveur Cloudflare (gratuit) pour réveiller les téléphones.
// - notifications des messages et appels, même appli fermée (Web Push, contenu chiffré)
// - relais d'appel Cloudflare (TURN) facultatif, pour les réseaux qui bloquent les appels directs
// Il ne voit jamais le contenu des messages : seulement « nouveau message » ou « appel », et le nom affiché.
// Réglages Cloudflare : une base KV liée sous le nom KV ; facultatif : TURN_ID et TURN_TOKEN (secrets).

const OK_ORIGINS = ['https://mouns00.github.io'];
const RL = new Map(), ICE = {}; // ICE : identifiants du relais d'appel gardés 1 h (ils valent 24 h) // anti-spam des notifications, en mémoire (aucune écriture KV : le quota gratuit est de 1000 par jour)
// Limite par personne (adresse IP) et par minute, pour que personne ne vide le quota Groq gratuit des autres. En mémoire : aucune écriture KV.
const LIMITES = { '/rappels': 20, '/alarme': 30, '/test': 6, '/chat': 30, '/vision': 10, '/transcribe': 6, '/stt': 40, '/signaler': 5, '/signalements': 10, '/lire': 15 }, COMPTE = new Map();
function tropDeDemandes(ip, path) {
  const max = LIMITES[path]; if (!max) return false;
  const k = path + ip, m = Math.floor(Date.now() / 60e3), c = COMPTE.get(k);
  if (COMPTE.size > 20000) COMPTE.clear();
  if (!c || c.m !== m) { COMPTE.set(k, { m, n: 1 }); return false; }
  return ++c.n > max;
}
const CHAT_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'];
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const te = new TextEncoder();
// Empreinte du code créateur (la même que dans js/app.js) : seul Mouns peut lire les signalements.
const CREA_H = 'b21931b8a8e3efe0a051b6fb7875d01b474b819fe26730d587403ce716a8aad6';
const hmac = async (k, d) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), d));

async function vapid(env) {
  let v = await env.KV.get('vapid', 'json');
  if (!v) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
    v = { priv: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)) };
    await env.KV.put('vapid', JSON.stringify(v));
  }
  return v;
}

async function send(env, sub, data, ttl) {
  const v = await vapid(env), url = new URL(sub.endpoint);
  // Jeton VAPID (ES256)
  const head = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64u(te.encode(JSON.stringify({ aud: url.origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'mailto:mouns@mouns-ai.app' })));
  const key = await crypto.subtle.importKey('jwk', v.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(head + '.' + claims)));
  // Chiffrement du contenu (RFC 8291, aes128gcm)
  const ua = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hmac(await hmac(auth, shared), cat(te.encode('WebPush: info\0'), ua, as, [1]));
  const salt = crypto.getRandomValues(new Uint8Array(16)), prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(te.encode('Content-Encoding: aes128gcm\0'), [1]))).slice(0, 16);
  const nonce = (await hmac(prk, cat(te.encode('Content-Encoding: nonce\0'), [1]))).slice(0, 12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(te.encode(JSON.stringify(data)), [2])));
  const body = cat(salt, [0, 0, 16, 0], [65], as, ct);
  return fetch(sub.endpoint, { method: 'POST', body, headers: { 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high', Authorization: `vapid t=${head}.${claims}.${sig}, k=${v.pub}` } });
}

// Veille auto : toutes les 6 h, MOUNS lit l'actu (Google News) et en garde un résumé daté.
const FEEDS = { 'À la une': '', 'Tech & IA': '/headlines/section/topic/TECHNOLOGY', 'Économie': '/headlines/section/topic/BUSINESS', 'Sport': '/headlines/section/topic/SPORTS', 'Divertissement': '/headlines/section/topic/ENTERTAINMENT', 'Science': '/headlines/section/topic/SCIENCE', 'Jeux vidéo': '/search?q=jeux%20vid%C3%A9o' };
// Appels natifs (appli Android) : envoi Firebase Cloud Messaging avec le compte de service GOOGLE_SA.
let fcmTok = null;
async function fcm(env, token, data) {
  const sa = JSON.parse(env.GOOGLE_SA);
  if (!fcmTok || fcmTok.exp < Date.now()) {
    const te = new TextEncoder(), now = Math.floor(Date.now() / 1000);
    const head = b64u(te.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
    const claim = b64u(te.encode(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })));
    const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    const sig = b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, te.encode(head + '.' + claim)));
    const r = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=' + head + '.' + claim + '.' + sig })).json();
    fcmTok = { at: r.access_token, exp: Date.now() + 50 * 60e3 };
  }
  const d = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)]));
  return fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, { method: 'POST', headers: { Authorization: 'Bearer ' + fcmTok.at, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: { token, data: d, android: { priority: 'HIGH', ttl: '30s' } } }) });
}

const unx = t => t.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).trim();
// Page web → titre et texte lisible, sans menus ni scripts.
const ENT = { nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', ucirc: 'û', ugrave: 'ù', icirc: 'î', oelig: 'œ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', ndash: '–', mdash: '—', euro: '€', deg: '°' };
function lisible(h) {
  const net = t => unx(t.replace(/&([a-z]+);/gi, (x, n) => ENT[n] ?? x).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))).replace(/[ \t\u00a0]+/g, ' ');
  const titre = net((h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim();
  h = h.replace(/<(script|style|noscript|svg|nav|footer|header|aside|form|iframe|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  const m = h.match(/<(article|main)\b[\s\S]*<\/\1>/i); if (m && m[0].length > 1500) h = m[0];
  const t1 = h.search(/<h1\b/i); if (t1 > 0 && h.length - t1 > 1500) h = h.slice(t1); // le texte commence au grand titre
  return { titre, texte: net(h.replace(/<(h[1-6]|li|p|br|tr|div|section|dt|dd)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/ ?: titleContent/g, '').replace(/ *\n[ \n]*/g, '\n').trim().slice(0, 60000) }; // l'appli garde les passages utiles
}
async function veille(env) {
  const parts = await Promise.all(Object.entries(FEEDS).map(async ([cat, q]) => {
    const r = await fetch('https://news.google.com/rss' + q + (q.includes('?') ? '&' : '?') + 'hl=fr&gl=FR&ceid=FR:fr').catch(() => null);
    const x = r && r.ok ? await r.text() : '';
    const items = [...x.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<\/item>/g)].slice(0, 8).map(m => '- ' + unx(m[1]));
    return items.length ? cat + ' :\n' + items.join('\n') : '';
  }));
  const raw = parts.filter(Boolean).join('\n\n');
  if (!raw) return null;
  let txt = raw;
  if (env.GROQ_KEY) for (const model of ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b']) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + env.GROQ_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, max_tokens: 1800, messages: [{ role: 'system', content: "Tu fais la veille d'actualité de MOUNS. À partir des titres, écris un résumé factuel en français, groupé par rubrique (titre de rubrique puis 2 à 5 points courts). Garde les noms, chiffres et dates exacts, n'invente rien, retire les doublons et le nom des médias." }, { role: 'user', content: raw }] }) }).catch(() => null);
    const j = r && r.ok ? await r.json().catch(() => ({})) : {};
    const t = ((j.choices || [])[0] || {}).message?.content;
    if (t) { txt = t.trim(); break; }
  }
  const v = { at: Date.now(), txt: txt.slice(0, 6000) };
  await env.KV.put('veille', JSON.stringify(v));
  return v;
}

// Rappels (rendez-vous, papiers qui expirent, démarches) : toutes les 10 min, on réveille les téléphones dont un rappel tombe.
// Le serveur ne connaît que l'heure et un numéro : le texte reste dans le téléphone. Lecture KV seulement quand un rappel est dû.
async function rappels(env, now) {
  const from = now - 10 * 60e3; let cursor;
  do {
    const r = await env.KV.list({ prefix: 'rap:', cursor }); cursor = r.list_complete ? null : r.cursor;
    await Promise.all(r.keys.filter(k => k.metadata && String(k.metadata.t || '').split(',').some(m => { const t = parseInt(m, 36) * 60e3; return t > from && t <= now; })).map(async k => {
      const v = await env.KV.get(k.name, 'json'); if (!v) return;
      for (const [id, at] of v.l) if (at > from && at <= now) {
        const res = await send(env, v.sub, { type: 'rappel', id, t: now }, 6 * 3600).catch(() => null);
        if (res && (res.status === 404 || res.status === 410)) { await env.KV.delete(k.name); return; }
      }
    }));
  } while (cursor);
}

// Alarmes et minuteurs demandés à MOUNS : rangés par minute (1 lecture KV par minute, 1 écriture par alarme).
async function alarmes(env, now) {
  const v = await env.KV.get('al:' + Math.floor(now / 60e3), 'json'); if (!v) return; // jamais en avance
  const st = await Promise.all(v.map(a => send(env, a.s, { type: 'rappel', id: a.id, t: now }, 600).then(r => r.status).catch(e => 'err ' + (e.message || e))));
  await env.KV.put('dbg:al', JSON.stringify({ t: now, n: v.length, st: st.slice(0, 20) }), { expirationTtl: 7 * 86400 }); // journal : dernier envoi d'alarmes
}

export default {
  async scheduled(ev, env, ctx) {
    if (ev.cron === '0 */6 * * *') return ctx.waitUntil(veille(env));
    const t = ev.scheduledTime; // chaque minute : alarmes ; toutes les 10 min : rappels
    ctx.waitUntil(Promise.all([alarmes(env, t), Math.floor(t / 60e3) % 10 === 0 ? rappels(env, t) : null]));
  },
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Content-Type': 'application/json' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (!OK_ORIGINS.includes(origin)) return new Response('Accès réservé à MOUNS', { status: 403 });
    const path = new URL(req.url).pathname, out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: cors });
    if (tropDeDemandes(req.headers.get('CF-Connecting-IP') || '', path)) return new Response(JSON.stringify({ err: 'MOUNS est très demandé, réessaie dans une minute.' }), { status: 429, headers: { ...cors, 'Retry-After': '60' } });
    try {
      if (path === '/veille') {
        let v = await env.KV.get('veille', 'json');
        if (!v || Date.now() - v.at > 8 * 3600e3) v = (await veille(env)) || v;
        return out(v || { at: 0, txt: '' });
      }
      if (path === '/dbg') return out((await env.KV.get('dbg:al', 'json')) || {});
      if (path === '/key') return out({ key: (await vapid(env)).pub });
      if (path === '/ice') {
        // Adresses pour les appels : STUN gratuit + relais d'appel (TURN) si configuré : Metered Open Relay (METERED_USER + METERED_PASS, ou METERED_APP + METERED_KEY) et/ou Cloudflare (TURN_ID + TURN_TOKEN).
        const stun = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
        if (ICE.v && Date.now() - ICE.at < 3600e3) return out({ iceServers: ICE.v });
        const extra = [];
        if (env.METERED_APP && env.METERED_KEY) {
          const r = await fetch(`https://${env.METERED_APP}.metered.live/api/v1/turn/credentials?apiKey=${env.METERED_KEY}`).catch(() => null);
          const j = r && r.ok ? await r.json().catch(() => []) : [];
          if (Array.isArray(j)) extra.push(...j.filter(x => x && x.urls && String(x.urls).includes('turn')));
        }
        if (env.METERED_USER && env.METERED_PASS) {
          // Identifiant fixe du tableau de bord Metered (nom d'utilisateur + mot de passe).
          const h = 'global.relay.metered.ca', c = { username: env.METERED_USER, credential: env.METERED_PASS };
          extra.push({ urls: `turn:${h}:80`, ...c }, { urls: `turn:${h}:80?transport=tcp`, ...c }, { urls: `turn:${h}:443`, ...c }, { urls: `turns:${h}:443?transport=tcp`, ...c });
        }
        if (env.TURN_ID && env.TURN_TOKEN) {
          const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { Authorization: 'Bearer ' + env.TURN_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: 86400 }) }).catch(() => null);
          const j = r && r.ok ? await r.json() : {};
          if (j.iceServers) extra.push(...[].concat(j.iceServers));
        }
        const v = [...stun, ...extra];
        if (extra.length) { ICE.v = v; ICE.at = Date.now(); }
        return out({ iceServers: v, relais: extra.length > 0 });
      }
      if (path === '/stt') {
        // Transcrit une phrase dite pendant un appel (pour « Mouns, … »). L'audio n'est pas gardé.
        if (!env.GROQ_KEY) return out({ err: 'pas de clé' }, 501);
        const fd = await req.formData(), f = fd.get('file'), lang = /^[a-z]{2}$/.test(fd.get('lang') || '') ? fd.get('lang') : 'fr';
        if (!f || f.size > 2e6) return out({ err: 'audio invalide' }, 400);
        const g = new FormData(); g.append('file', f, 'voix.webm'); g.append('model', 'whisper-large-v3-turbo'); g.append('language', lang); g.append('prompt', 'Mouns, MOUNS.'); g.append('response_format', 'json');
        const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + env.GROQ_KEY }, body: g });
        const j = await r.json().catch(() => ({}));
        return out({ text: j.text || '' }, r.ok ? 200 : 502);
      }
      if (path === '/transcribe') {
        // Transcrit un fichier audio ou vidéo envoyé à MOUNS (musique, vocal, vidéo). Rien n'est gardé.
        if (!env.GROQ_KEY) return out({ err: 'pas de clé' }, 501);
        const f = (await req.formData()).get('file');
        if (!f || f.size > 25e6) return out({ err: 'fichier trop lourd (25 Mo max)' }, 400);
        const g = new FormData(); g.append('file', f, f.name || 'media.mp4'); g.append('model', 'whisper-large-v3-turbo'); g.append('response_format', 'json');
        const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + env.GROQ_KEY }, body: g });
        const j = await r.json().catch(() => ({}));
        return out({ text: j.text || '', err: r.ok ? undefined : ((j.error || {}).message || 'transcription impossible') }, r.ok ? 200 : 502);
      }
      if (path === '/news') {
        // Actualités récentes pour l'outil « actualites » de MOUNS : Google Actualités, sinon Bing Actualités. Rapide, en français.
        const q = (new URL(req.url).searchParams.get('q') || '').slice(0, 200).trim(), dbg = [];
        const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; MOUNS/2.17; +https://mouns00.github.io/Mouns-IA/)', 'Accept-Language': 'fr-FR,fr;q=0.9' };
        const parse = xml => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 10).map(m => { const g = t => unx((m[1].match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>')) || [])[1] || ''); let url = g('link'); try { url = new URL(url).searchParams.get('url') || url; } catch (e) {} return { titre: g('title'), site: g('source') || g('News:Source'), date: g('pubDate'), url }; }).filter(i => i.titre);
        const srcs = [
          'https://www.bing.com/news/search?format=rss&setlang=fr-FR&cc=FR&q=' + encodeURIComponent(q || 'actualités France'),
          'https://news.google.com/rss' + (q ? '/search?q=' + encodeURIComponent(q + ' when:30d') + '&' : '?') + 'hl=fr&gl=FR&ceid=FR:fr',
        ];
        for (const u of srcs) {
          const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 3000);
          const r = await fetch(u, { headers: UA, signal: ac.signal, redirect: 'manual' }).catch(e => ({ ok: false, status: String(e.name) }));
          clearTimeout(tm); dbg.push(r.status);
          const items = r.ok ? parse(await r.text().catch(() => '')) : [];
          if (items.length) return out({ items, src: u.includes('bing') ? 'bing' : 'google' });
        }
        return out({ items: [], dbg });
      }
      if (path === '/web') {
        // Recherche web générale pour l'outil « chercher_web » : Tavily (si une clé est ajoutée), sinon DuckDuckGo, sinon Bing.
        const q = (new URL(req.url).searchParams.get('q') || '').slice(0, 200).trim(), dbg = [];
        if (!q) return out({ items: [] });
        const UA = { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36', 'Accept-Language': 'fr-FR,fr;q=0.9' };
        const get = async (u, o = {}) => { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), o.ms || 4000); try { const r = await fetch(u, { ...o, headers: { ...UA, ...(o.headers || {}) }, signal: ac.signal }); dbg.push(r.status); return r.ok ? await r.text() : ''; } catch (e) { dbg.push(e.name); return ''; } finally { clearTimeout(tm); } };
        const strip = t => unx(String(t || '').replace(/<[^>]+>/g, ' ').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))).replace(/\s+/g, ' ').trim();
        const words = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !/^(les|des|une|est|pour|dans|avec|sur|qui|que|quoi|aux|the|and|du|de)$/.test(w));
        const score = i => words.filter(w => (i.titre + ' ' + i.extrait).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(w)).length, fits = i => !words.length || score(i) >= Math.ceil(words.length / 2);
        if (env.TAVILY_KEY) {
          const t = await get('https://api.tavily.com/search', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.TAVILY_KEY }, body: JSON.stringify({ query: q, max_results: 8 }) });
          try { const items = (JSON.parse(t).results || []).map(r => ({ titre: r.title, url: r.url, extrait: String(r.content || '').slice(0, 500) })); if (items.length) return out({ items, src: 'tavily' }); } catch (e) {}
        }
        const d = await get('https://html.duckduckgo.com/html/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'kl=fr-fr&q=' + encodeURIComponent(q), ms: 3500 });
        let items = [...d.matchAll(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g)].map(m => { let u = unx(m[1]); try { u = new URL(u, 'https://duckduckgo.com').searchParams.get('uddg') || u; } catch (e) {} return { titre: strip(m[2]), url: u, extrait: strip(m[3]) }; }).filter(i => /^https?:/.test(i.url) && !/duckduckgo\.com\/y\.js/.test(i.url));
        if (items.length) return out({ items: items.slice(0, 8), src: 'ddg' });
        const b = await get('https://www.bing.com/search?format=rss&setlang=fr-FR&cc=FR&count=15&q=' + encodeURIComponent(q));
        items = [...b.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => { const g = t => strip((m[1].match(new RegExp('<' + t + '>([\\s\\S]*?)</' + t + '>')) || [])[1]); return { titre: g('title'), url: g('link'), extrait: g('description') }; }).filter(i => i.titre && /^https?:/.test(i.url) && fits(i)).sort((a, c) => score(c) - score(a));
        return out({ items: items.slice(0, 8), src: 'bing', dbg });
      }
      if (path === '/lire') {
        // Lit une page pour MOUNS (« résume ce lien », fiche officielle).
        let u; try { u = new URL(new URL(req.url).searchParams.get('u') || ''); } catch (e) {}
        if (!u || !/^https?:$/.test(u.protocol) || !/\.[a-z]{2,}$/i.test(u.hostname)) return out({ err: 'adresse invalide' }, 400);
        const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000);
        try {
          const r = await fetch(u.href, { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36', 'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.6' }, signal: ac.signal }), type = r.headers.get('content-type') || '';
          if (!r.ok || !/html|text\/plain/.test(type)) return out({ err: 'page illisible', status: r.status }, 502);
          let cs = (type.match(/charset=["']?([\w-]+)/i) || [])[1] || 'utf-8', dec; try { dec = new TextDecoder(cs); } catch (e) { dec = new TextDecoder(); }
          return out(lisible(dec.decode((await r.arrayBuffer()).slice(0, 6e5))));
        } catch (e) { return out({ err: 'page illisible' }, 502); } finally { clearTimeout(tm); }
      }
      const x = await req.json();
      if (path === '/chat') {
        // Recherche de MOUNS pour ceux qui n'ont pas de clé : Groq avec les outils (météo, lieux, Wikipédia, actu…).
        if (!env.GROQ_KEY && !env.MISTRAL_KEY && !env.AI) return out({ err: 'pas de clé' }, 501);
        const body = { model: CHAT_MODELS.includes(x.model) ? x.model : CHAT_MODELS[0], messages: [].concat(x.messages || []).slice(-40), max_tokens: Math.min(+x.max_tokens || 3000, 6000) };
        for (const k of ['tools', 'tool_choice', 'stream', 'reasoning_effort', 'reasoning_format', 'temperature', 'seed']) if (x[k] !== undefined) body[k] = x[k];
        let r = env.GROQ_KEY ? await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + env.GROQ_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) : null;
        // Groq saturé (quota gratuit) : relais Mistral gratuit (clé MISTRAL_KEY), pour que MOUNS réponde toujours.
        if ((!r || r.status === 413 || r.status === 429 || r.status >= 500) && env.MISTRAL_KEY) {
          const id9 = i => (String(i || '').replace(/[^a-zA-Z0-9]/g, '') + '000000000').slice(-9);
          const mb = { messages: body.messages.map(m => ({ role: m.role, content: m.content ?? '', ...(m.tool_calls ? { tool_calls: m.tool_calls.map(c => ({ ...c, id: id9(c.id) })) } : {}), ...(m.tool_call_id ? { tool_call_id: id9(m.tool_call_id) } : {}) })), max_tokens: body.max_tokens };
          for (const k of ['tools', 'tool_choice', 'stream', 'temperature']) if (body[k] !== undefined) mb[k] = body[k];
          for (const model of ['mistral-medium-latest', 'mistral-small-latest']) {
            const r2 = await fetch('https://api.mistral.ai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + env.MISTRAL_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...mb, model }) });
            if (r2.ok || !r) { r = r2; if (r2.ok) break; }
          }
        }
        // Dernier secours : l'IA gratuite de Cloudflare (10 000 neurones par jour), sans clé. Pas pour les recherches avec outils.
        if ((!r || r.status === 413 || r.status === 429 || r.status >= 500) && env.AI && !x.tools) {
          try {
            const o = await env.AI.run('@cf/openai/gpt-oss-120b', { messages: body.messages.map(m => ({ role: m.role, content: String(m.content || '') })), max_tokens: body.max_tokens });
            const text = o.response || o.choices?.[0]?.message?.content || [].concat(o.output || []).filter(i => i.type === 'message').flatMap(i => i.content || []).map(c => c.text || '').join('');
            if (text) {
              const model = 'gpt-oss-120b · secours';
              if (!body.stream) return out({ model, choices: [{ message: { role: 'assistant', content: text } }] });
              return new Response('data: ' + JSON.stringify({ model, choices: [{ delta: { content: text } }] }) + '\n\ndata: [DONE]\n\n', { headers: { ...cors, 'Content-Type': 'text/event-stream' } });
            }
          } catch (e) { if (!r) return out({ err: 'secours : ' + e.message }, 503); }
        }
        if (!r) return out({ err: 'aucune IA disponible' }, 503);
        return new Response(r.body, { status: r.status, headers: { ...cors, 'Content-Type': r.headers.get('Content-Type') || 'application/json' } });
      }
      if (path === '/vision') {
        // Décrit une ou plusieurs images (photos, images d'une vidéo) pour MOUNS. Rien n'est gardé.
        if (!env.GROQ_KEY) return out({ err: 'pas de clé' }, 501);
        const imgs = [].concat(x.images || []).filter(u => typeof u === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(u)).slice(0, 5);
        if (!imgs.length) return out({ err: 'aucune image' }, 400);
        const content = [{ type: 'text', text: String(x.prompt || 'Décris précisément cette image en français.').slice(0, 3000) }, ...imgs.map(u => ({ type: 'image_url', image_url: { url: u } }))];
        let last = '';
        const ids = ((await (await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer ' + env.GROQ_KEY } })).json().catch(() => ({}))).data || []).map(m => m.id);
        const cand = [...new Set(['meta-llama/llama-4-scout-17b-16e-instruct', ...ids.filter(i => /vision|[-_]vl|llama-4|scout|maverick|gemma|omni|multimodal|kimi|qwen/i.test(i))])].slice(0, 6);
        if (x.list) return out({ ids });
        for (const model of cand) {
          const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + env.GROQ_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, max_tokens: 1500, messages: [{ role: 'user', content }] }) });
          const j = await r.json().catch(() => ({}));
          if (r.ok) return out({ text: ((j.choices || [])[0] || {}).message?.content || '' });
          last = model + ' : ' + ((j.error || {}).message || String(r.status));
        }
        // Groq saturé : la vision gratuite de Cloudflare prend le relais.
        if (env.AI) try {
          const o = await env.AI.run('@cf/meta/llama-4-scout-17b-16e-instruct', { messages: [{ role: 'user', content }], max_tokens: 1500 });
          const t = o.response ?? ((o.choices || [])[0] || {}).message?.content;
          if (t) return out({ text: typeof t === 'string' ? t : JSON.stringify(t), secours: 1 });
        } catch (e) { last += ' ; secours : ' + e.message; }
        return out({ err: last, tried: cand }, 502);
      }
      if (path === '/signaler') {
        // Contenu choquant ou utilisateur signalé depuis l'appli. Gardé 6 mois, lu par Mouns seulement.
        const t = Date.now(), r = { t, type: String(x.type || '').slice(0, 40), raison: String(x.raison || '').slice(0, 300), txt: String(x.txt || '').slice(0, 3000) };
        if (!r.txt) return out({ err: 'vide' }, 400);
        await env.KV.put('rep:' + (1e13 - t) + Math.random().toString(36).slice(2, 6), JSON.stringify(r), { expirationTtl: 180 * 86400 }); // clé inversée : les plus récents d'abord
        return out({ ok: 1 });
      }
      if (path === '/signalements') {
        const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(String(x.code || ''))))].map(b => b.toString(16).padStart(2, '0')).join('');
        if (h !== (env.CREA_H || CREA_H)) return out({ err: 'refusé' }, 403);
        const k = (await env.KV.list({ prefix: 'rep:', limit: 50 })).keys;
        return out({ l: (await Promise.all(k.map(e => env.KV.get(e.name, 'json')))).filter(Boolean) });
      }
      if (path === '/alarme' || path === '/test') {
        if (!x.sub || !/^https:\/\//.test(x.sub.endpoint || '') || !x.sub.keys) return out({ err: 'invalide' }, 400);
        const sub = { endpoint: x.sub.endpoint, keys: x.sub.keys }, now = Date.now();
        if (path === '/test') { const r = await send(env, sub, { type: 'rappel', id: 'test', t: now }, 600); return out({ ok: r.ok ? 1 : 0, status: r.status }); }
        const m = Math.ceil(+x.at / 60e3), k = 'al:' + m;
        if (!/^[\w-]{1,40}$/.test(x.id || '') || !(m * 60e3 > now && m * 60e3 < now + 400 * 864e5)) return out({ err: 'invalide' }, 400);
        const l = ((await env.KV.get(k, 'json')) || []).filter(a => !(a.id === x.id && a.s.endpoint === sub.endpoint));
        if (!x.del) l.push({ s: sub, id: x.id });
        if (l.length) await env.KV.put(k, JSON.stringify(l.slice(-500)), { expirationTtl: Math.max(120, Math.round((m * 60e3 - now) / 1e3) + 3600) }); else await env.KV.delete(k);
        return out({ ok: 1, at: m * 60e3 });
      }
      if (path === '/rappels') {
        if (!x.sub || !/^https:\/\//.test(x.sub.endpoint || '') || !x.sub.keys) return out({ err: 'invalide' }, 400);
        const key = 'rap:' + b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x.sub.endpoint))).slice(0, 32), now = Date.now();
        const l = [].concat(x.list || []).filter(r => r && /^[\w-]{1,40}$/.test(r.id) && r.at > now && r.at < now + 70 * 864e5).slice(0, 80).map(r => [r.id, Math.round(r.at / 60e3) * 60e3]);
        if (!l.length) { await env.KV.delete(key); return out({ ok: 1 }); }
        await env.KV.put(key, JSON.stringify({ sub: { endpoint: x.sub.endpoint, keys: x.sub.keys }, l }), { expirationTtl: 75 * 86400, metadata: { t: l.map(r => (r[1] / 60e3).toString(36)).join(',') } });
        return out({ ok: 1 });
      }
      if (path === '/sub') {
        // appli Android : un jeton Firebase seul suffit (sans notifications du navigateur)
        const fcmId = /^[\w:-]{20,400}$/.test(x.fcm || '') ? x.fcm : undefined, web = x.sub && /^https:\/\//.test(x.sub.endpoint || '') && x.sub.keys;
        if (!/^[0-9a-f]{64}$/.test(x.pk) || (!web && !fcmId)) return out({ err: 'invalide' }, 400);
        const prefs = x.prefs ? { msg: x.prefs.msg !== false, call: x.prefs.call !== false, mute: [].concat(x.prefs.mute || []).slice(0, 50).map(m => String(m).slice(0, 2000)) } : undefined;
        // un même compte peut avoir plusieurs appareils ou versions (appli, bêta, iPhone…) : on les garde tous (5 max)
        const ent = web ? { ...x.sub, prefs, fcmId } : { endpoint: 'fcm:' + fcmId, prefs, fcmId };
        const old = [].concat((await env.KV.get('sub:' + x.pk, 'json')) || []).filter(o => o && o.endpoint !== ent.endpoint && !(fcmId && o.fcmId === fcmId));
        await env.KV.put('sub:' + x.pk, JSON.stringify([ent, ...old].slice(0, 5)), { expirationTtl: 60 * 86400 });
        return out({ ok: 1 });
      }
      if (path === '/notify') {
        const to = [].concat(x.to || []).filter(p => /^[0-9a-f]{64}$/.test(p)).slice(0, 30), call = x.type === 'call';
        const data = { type: call ? 'call' : ['end', 'missed', 'declined'].includes(x.type) ? x.type : 'msg', from: String(x.from || '').slice(0, 40), video: !!x.video, room: String(x.room || '').slice(0, 2000), t: Date.now() };
        if (call && /^[0-9a-f]{64}$/.test(x.back || '')) data.back = x.back; // pour prévenir l'appelant d'un refus
        await Promise.all(to.map(async p => { try {
          // anti-spam : 1 notification de message toutes les 5 s par personne (les appels passent toujours)
          if (data.type === 'msg') { const t = Date.now(); if (t - (RL.get(p) || 0) < 5000) return; RL.set(p, t); if (RL.size > 5000) RL.clear(); }
          const subs = [].concat((await env.KV.get('sub:' + p, 'json')) || []); if (!subs.length) return;
          const dead = new Set();
          await Promise.all(subs.map(async s => {
            if (s.prefs && ((data.type === 'msg' && (!s.prefs.msg || (s.prefs.mute || []).includes(data.room))) || (data.type === 'missed' && !s.prefs.call))) return;
            if (s.fcmId && env.GOOGLE_SA && data.type !== 'msg' && data.type !== 'declined') { const f = await fcm(env, s.fcmId, data).catch(() => null); if (f && f.ok) return; } // jeton mort : on passe par la notification web
            if (!/^https:\/\//.test(s.endpoint || '')) return;
            const r = await send(env, s, data, call || data.type === 'end' ? 30 : 86400).catch(() => null);
            if (r && (r.status === 404 || r.status === 410)) dead.add(s.endpoint);
          }));
          if (dead.size) { const keep = subs.filter(s => !dead.has(s.endpoint)); if (keep.length) await env.KV.put('sub:' + p, JSON.stringify(keep), { expirationTtl: 60 * 86400 }); else await env.KV.delete('sub:' + p); }
        } catch (e) {} }));
        return out({ ok: 1 });
      }
    } catch (e) { return out({ err: String(e.message || e) }, 500); }
    return out({ err: 'inconnu' }, 404);
  }
};
