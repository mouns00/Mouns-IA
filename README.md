# MOUNS

L’intelligence artificielle de Mouns, avec son petit tigre aux couleurs de l’Algérie.

Appli web installable sur téléphone : discussion, recherche web avec sources, lecture de photos et documents, images, vidéos, applis et jeux, mode vocal et mode hors ligne.

© 2026 Mounir Ouali. Tous droits réservés.

## Développement

- `gh-pages` : production, servie sur https://mouns00.github.io/Mouns-IA/
- `dev` : travail en cours, publié pour essai sur https://mouns00.github.io/Mouns-IA/beta/
- `main` : sources validées ; `stable-v2.1` : version de secours.
- Tests : `python tests/run_tests.py` (Playwright, aucune vraie clé). Historique : `CHANGELOG.md`.

## Données envoyées aux services tiers

MOUNS n'a pas de base de données : conversations, mémoire, Papio et budget restent dans le téléphone (stockage du navigateur). Ne partent que les données nécessaires à chaque demande :

| Service | Quand | Ce qui part |
|---|---|---|
| Serveur MOUNS (Cloudflare Worker, `mouns.tupacshadow01.workers.dev`) | Cerveau Génie, images, voix naturelle (par défaut) | Le message et l'historique de la conversation, la demande d'image, le texte à lire. Relayé à Pollinations avec la clé de Mouns ; l'adresse IP sert seulement à limiter à 30 demandes par minute ; le code du serveur n'enregistre rien. |
| Pollinations (`gen.`, `text.`, `image.pollinations.ai`) | Génie, mode Gratuit, images, voix | Mêmes données (via le serveur MOUNS, ou directement si le compte personnel est branché ou en secours). |
| Google Gemini | Cerveau Google (clé de l'utilisateur) | Messages, photos et documents joints. |
| Groq | Cerveau Turbo (clé de l'utilisateur) | Messages. |
| OpenStreetMap Nominatim, Wikipédia, Open-Meteo, GDELT, r.jina.ai | Recherches automatiques | Les mots recherchés, le nom d'un lieu ou l'adresse d'une page à lire. |
| Wikipédia, Wikimedia Commons, Openverse | Vraies photos (personne, lieu, objet réel) | Le nom du sujet cherché. Les photos affichées sont libres de droits, avec auteur et licence. Le lien Google Images ne s'ouvre que si l'utilisateur le touche. |
| Relais Nostr (`relay.damus.io`, `nos.lol`, `relay.primal.net`) | Messagerie | Messages chiffrés de bout en bout (NIP-17) ; les relais ne peuvent pas les lire. |
| Blossom `nostr.download` | Photos, vidéos, fichiers et vocaux de la messagerie | Fichiers chiffrés dans le téléphone (AES-GCM) avant l'envoi. |
| jsDelivr, Google Fonts, Hugging Face | Chargement de l'appli et du cerveau hors ligne | Rien de personnel : simples téléchargements de fichiers. |

Aucune clé secrète n'est dans le code public : la clé Pollinations du serveur est rangée dans Cloudflare (secret `POLLEN_KEY`), et les clés personnelles restent dans le téléphone de l'utilisateur.
