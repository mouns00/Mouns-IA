# Appli Android de MOUNS AI (APK)

L'APK est une Trusted Web Activity : elle ouvre https://mouns00.github.io/Mouns-IA/ dans Chrome, en plein écran.
Les données (conversations, clés, Papio, budget) restent celles de Chrome pour ce site.

- Paquet : `io.github.mouns00.mouns`, version 1.0.0 (code 1), Android 5 minimum, cible Android 16 (API 36).
- Généré avec `@bubblewrap/core` 1.28.1 (`node gen.js <dossier>`), compilé par `build.sh` (SDK Android + Gradle).
- La clé de signature n'est pas dans ce dépôt. Empreinte SHA-256 du certificat :
  `DE:0C:89:3B:BD:69:58:2A:54:38:E6:45:8C:87:59:F7:33:5D:04:DF:14:D5:7A:BE:14:65:BD:D4:2C:55:9F:BB`
- Pour enlever la barre d'adresse, `assetlinks.json` doit être servi à
  `https://mouns00.github.io/.well-known/assetlinks.json` (dépôt `mouns00.github.io`, avec un fichier `.nojekyll`).

## Version 1.1.0 (code 3) — paiement Google Play + appels façon WhatsApp
- `gen.js` génère le projet avec `enableNotifications: true` et `playBilling` (abonnement MOUNS Premium `mouns_premium`).
- `natif/` : fichiers à copier par-dessus le projet généré (`app/src/main/java/io/github/mouns00/mouns/`, `AndroidManifest.xml`, `app/build.gradle`, `build.gradle` racine) :
  Firebase Cloud Messaging (`MounsFcm`), grand écran d'appel sur l'écran verrouillé (`AppelActivity`), jeton Firebase passé au site (`?fcm=`).
- Il faut aussi `app/google-services.json` (Firebase, projet Google Cloud mouns-517315).
- Clé d'importation Play : alias `mouns`, SHA-256 75:40:93:4A:… (fichier « MOUNS cle de signature.zip » dans le Drive).
