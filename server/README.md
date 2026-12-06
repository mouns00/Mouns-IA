# Serveur MOUNS (Cloudflare Worker)

Il donne à tous les utilisateurs de MOUNS le Génie, les belles images et la voix naturelle, sans clé ni connexion.
Il relaie les demandes vers Pollinations avec la clé secrète de Mouns, rangée dans Cloudflare (secret `POLLEN_KEY`) :
la clé n'est jamais dans ce dépôt, ni dans l'appli.

Protections :
- seule l'appli (https://mouns00.github.io) peut l'appeler ;
- seuls les modèles gratuits utilisés par MOUNS passent (un autre modèle est remplacé par le Génie) ;
- 30 demandes par minute et par appareil ; longueur des réponses, taille des images et du texte lu plafonnées.

Quand les crédits gratuits du jour sont épuisés, Pollinations refuse et l'appli passe toute seule au mode gratuit.

## Mise en place (une seule fois)
1. Sur https://enter.pollinations.ai, créer une clé **secrète** (`sk_…`) et la copier.
2. Sur https://dash.cloudflare.com, créer un compte, puis **Workers & Pages → Create → Hello World**, nom `mouns`, **Deploy**.
3. **Edit code** : tout effacer, coller `worker.js`, **Deploy**.
4. **Settings → Variables and Secrets → Add** : type *Secret*, nom `POLLEN_KEY`, valeur = la clé `sk_…`, puis enregistrer.
5. Mettre l'adresse du Worker (`https://mouns.<compte>.workers.dev`) dans `SERVER_DEFAULT` (js/app.js).

Test local sans Cloudflare : `node server/test-worker.mjs`.
