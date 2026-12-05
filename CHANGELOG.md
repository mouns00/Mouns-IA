# Journal des versions de MOUNS

## 2.2 bêta (branche `dev`, publiée sur `/beta/`)
- Corrige `sw.js`, vide depuis la v2 : l'appli s'ouvre de nouveau hors ligne. La bêta a son propre cache.
- Bouton « Exporter mes données » : conversations, mémoire et réglages en JSON, sans les clés API.
- Badge « BÊTA » quand l'appli tourne depuis `/beta/`.
- Tests automatiques dans `tests/` (réponses des fournisseurs simulées), lancés par GitHub Actions.

## 2.1 (5 décembre 2026) — branche de secours `stable-v2.1`
- Bouton « Coller ma clé » : range la clé copiée selon son début (`gsk_`, `AIza`, `pk_`/`sk_`).

## 2.0 (5 décembre 2026)
- Mode Turbo (Groq), bascule vers Google, bouton Réflexion, images Pollinations, nouvelle fenêtre de discussion.

## 1.1 (5 décembre 2026)
- Corrige l'erreur 429 des clés gratuites Google, double appui sur Envoyer.

## 1.0 (5 décembre 2026)
- Première version : discussion, images, vidéos (payantes), applis et jeux, voix, hors ligne.
