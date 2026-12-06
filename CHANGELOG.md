# Journal des versions de MOUNS

## 2.4 bêta (messagerie chiffrée)
- Messagerie entre amis et en groupe, chiffrée de bout en bout (Nostr : enveloppes scellées NIP-59, chiffrement NIP-44), sans numéro de téléphone ni serveur MOUNS.
- « @MOUNS » dans une discussion : l'IA répond dans le groupe, avec la clé de la personne qui l'appelle (affiché « MOUNS AI · via … »).
- Profil : code ami à partager, invitation, sauvegarde de la clé secrète ; contacts inconnus à ajouter ou bloquer.
- Bibliothèque nostr-tools 2.26.1 embarquée dans `js/vendor/` (aucun CDN).
- Test automatique à deux téléphones avec un relais local (`tests/test_messaging.py`).

## 2.3 (6 décembre 2026, phase 3 : interface)
- Nouvelle accueil : « MOUNS AI », slogan et sous-titre, 4 raccourcis (Image, Appli / jeu, Document, Voix), missions, « Reprendre » les 3 dernières conversations. L'appli s'ouvre sur l'accueil.
- Menu : Nouvelle conversation, Conversations avec recherche, Créations (applis et images retrouvées dans l'historique, à relancer ou télécharger), Réglages.
- Thème clair, sombre ou automatique (Réglages → Thème).
- Grand écran (1000 px et plus) : le menu devient une colonne fixe.
- Accessibilité : panneaux en dialogue, touche Échap, focus gardé dans le panneau ouvert puis rendu.
- Code séparé : `css/app.css`, `js/app.js` ; `index.html` ne contient plus que la structure.

## 2.2 (6 décembre 2026)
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
