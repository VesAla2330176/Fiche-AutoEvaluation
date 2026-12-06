# Fiche AutoEvaluation

Questionnaire d'autoévaluation pour le cours de Sciences de la Nature (Cégep de Jonquière). L'étudiant crée un compte ou se connecte par courriel et mot de passe, remplit une fiche de 16 critères (rigueur scientifique et autonomie), ajoute une photo de profil, puis retrouve sa fiche à chaque connexion.

## Technologies

- **Firebase Hosting** : héberge le site statique
- **Firebase Authentication** : connexion par courriel et mot de passe
- **Cloud Firestore** : enregistre la fiche dans `evaluations/{uid}`
- **Supabase Storage** : stocke la photo de profil (bucket `collection`, dossier `objets/`)
- HTML, CSS et JavaScript (modules ES), sans framework ni build

## Structure du projet

```text
Lab3-Firebase/
├── public/
│   ├── common/init.js      Configuration Firebase et Supabase
│   ├── app.js              Logique de la page
│   ├── index.html
│   ├── style.css
│   └── photo.png
├── docs/                   Tutoriel pas à pas
├── firebase.json
├── firestore.rules
├── firestore.indexes.json
├── supabase-storage.sql    Bucket et règles Supabase (à exécuter dans le SQL Editor)
└── package.json
```

## Prérequis

- Node.js 20 ou plus
- Visual Studio Code avec l'extension Live Server
- Un compte Google (console Firebase) et un compte Supabase

## Installation

```powershell
npm install
npx firebase login
```

Le projet Firebase utilisé est défini dans `.firebaserc` (`authentification-test-8463a`).

## Configuration

Dans `public/common/init.js`, vérifier ces valeurs :

- `firebaseConfig` : copiée depuis la console Firebase (Settings → General → Your apps)
- `SUPABASE_URL` et `SUPABASE_PUBLISHABLE_KEY` : copiées depuis Supabase (Project Overview → Copy)

N'utiliser jamais la clé `sb_secret_` dans la page.

## Lancer en local

Ouvrir le dossier dans VS Code, puis clic droit sur `public/index.html` → **Open with Live Server**. Ne pas ouvrir le fichier par double-clic : les modules ES ne se chargent pas en `file://`.

## Déployer

```powershell
npx firebase deploy
```

L'adresse publique s'affiche à la fin : `https://<id-du-projet>.web.app`.

## Règles Firestore

Les règles de `firestore.rules` sont celles du mode test : lecture et écriture ouvertes jusqu'à la date d'expiration. Si l'enregistrement échoue avec `permission-denied`, repousser la date puis redéployer :

```powershell
npx firebase deploy --only firestore:rules
```

Ces règles conviennent à un laboratoire, pas à une mise en production.

## Documentation

Le tutoriel complet est dans `docs/Tutoriel Sciences de la Nature.docx`.
