# Appli Android de MOUNS AI (APK)

L'APK est une Trusted Web Activity : elle ouvre https://mouns00.github.io/Mouns-IA/ dans Chrome, en plein écran.
Les données (conversations, clés, Papio, budget) restent celles de Chrome pour ce site.

- Paquet : `io.github.mouns00.mouns`, version 1.0.0 (code 1), Android 5 minimum, cible Android 16 (API 36).
- Généré avec `@bubblewrap/core` 1.28.1 (`node gen.js <dossier>`), compilé par `build.sh` (SDK Android + Gradle).
- La clé de signature n'est pas dans ce dépôt. Empreinte SHA-256 du certificat :
  `DE:0C:89:3B:BD:69:58:2A:54:38:E6:45:8C:87:59:F7:33:5D:04:DF:14:D5:7A:BE:14:65:BD:D4:2C:55:9F:BB`
- Pour enlever la barre d'adresse, `assetlinks.json` doit être servi à
  `https://mouns00.github.io/.well-known/assetlinks.json` (dépôt `mouns00.github.io`, avec un fichier `.nojekyll`).
