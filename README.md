# MOUNS

L’intelligence artificielle de Mouns, avec son fennec aux couleurs de l’Algérie.

Appli web installable sur téléphone (et ouverte par l’appli Android) : discussion avec recherche web et sources, photos et documents lus, images, applis et jeux, mode vocal, messagerie chiffrée avec appels, et outils du quotidien (papiers, argent, alarmes, démarches, santé).

© 2026 Mounir Ouali. Tous droits réservés.

## Développement

- `gh-pages` : production, servie sur https://mouns00.github.io/Mouns-IA/ ; un envoi sur cette branche met à jour le site, et le serveur si `serveur/` a changé.
- `beta/` : version d’essai sur https://mouns00.github.io/Mouns-IA/beta/ ; `stable-v3.11.1` : version de secours.
- Tests, sans clé ni appel réseau : `node tests/aiguillage.test.js` et `node tests/serveur.test.mjs`. Historique : `CHANGELOG.md`.

| Fichier | Rôle |
|---|---|
| `index.html`, `css/mouns.css` | Écrans et apparence |
| `js/app.js` | Toute l’appli |
| `js/aiguillage.js` | Comprend la demande : météo, actualité, recherche, image, alarme… |
| `js/fiches.json` | Titres des fiches officielles de service-public.gouv.fr (DILA, Licence Ouverte) : MOUNS y retrouve la bonne fiche, puis la lit en direct |
| `js/jeux.js`, `js/devi.js` | Questions des jeux et devinettes |
| `js/langues/` | Interface traduite (en, ar, es, de, it, pt, tr) ; les autres langues sont traduites par l’IA à la première ouverture |
| `js/tour.js`, `js/compte.js` | Visite de la première ouverture ; compte Google facultatif |
| `sw.js` | Hors ligne, notifications, rappels |
| `serveur/mouns-push.js` | Serveur : IA, dictée, recherche, lecture de pages, notifications, alarmes, appels, signalements |

Après un changement de l’appli, augmenter le numéro du cache dans `sw.js`.

## Données envoyées aux services

Conversations, mémoire, papiers, dépenses et rendez-vous restent dans le téléphone. Ne part que ce qu’il faut pour répondre :

| Service | Quand | Ce qui part |
|---|---|---|
| Serveurs MOUNS (Cloudflare Workers `mouns-push`, `mouns-turbo`, `mouns`) | Presque chaque demande | La demande, relayée aux services ci-dessous avec les clés de Mouns. L’adresse IP sert seulement à limiter le nombre de demandes. |
| Groq, puis Cloudflare AI, Mistral ou Pollinations en secours | Réponses, dictée, lecture de photos | La conversation en cours, la photo ou l’enregistrement. |
| Pollinations | Images, voix naturelle | La description de l’image, le texte à lire. |
| Google Gemini, Groq ou Pollinations en direct | Seulement si l’utilisateur met sa propre clé | Messages, photos et documents. |
| Tavily, DuckDuckGo, Bing, Google Actualités, Wikipédia, r.jina.ai | Recherche web et actualité | Les mots cherchés ou l’adresse de la page à lire. |
| Open-Meteo, MET Norway | Météo | La ville ou la position arrondie. |
| Wikimedia Commons, Openverse | Vraies photos | Le sujet cherché. |
| Relais Nostr (`relay.damus.io`, `nos.lol`, `relay.primal.net`) | Messagerie | Messages chiffrés de bout en bout (NIP-17). |
| `nostr.download` | Photos et fichiers de la messagerie | Fichiers chiffrés dans le téléphone avant l’envoi. |
| Metered, Google Firebase | Appels et notifications | Flux chiffré des appels ; jeton de l’appareil. |
| Supabase | Compte Google, facultatif | Adresse e-mail et état de l’abonnement. |
| jsDelivr | Lecture des PDF et du texte des photos | Rien : téléchargement de pdf.js et Tesseract. |

Gardés sur `mouns-push` : le jeton de notification (60 jours), l’heure et le numéro des rappels et alarmes jusqu’à leur envoi, et les signalements (6 mois). Aucune clé secrète n’est dans le code public : elles sont dans GitHub et Cloudflare.
