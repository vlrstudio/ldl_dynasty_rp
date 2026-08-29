# Loading Screen — Dark Medieval

Écran de chargement Garry’s Mod pour un serveur RP médiéval sombre. Page HTML statique, sans framework, prévue pour GitHub Pages et le navigateur intégré de Garry’s Mod.

## 1. Installation

1. Copiez le dossier `loading-screen/` tel quel (ou utilisez-le comme racine d’un dépôt GitHub).
2. Placez votre logo et votre arrière-plan dans `assets/` (voir sections 2 et 3).
3. Publiez le site (section 8).
4. Reliez l’URL à votre serveur Garry’s Mod (section 9).

Aucune installation Node, PHP ou base de données n’est nécessaire.

## 2. Logo

Placez votre fichier ici, **sans changer le nom** :

```text
assets/logo.png
```

PNG transparent recommandé. Le logo est volontairement contenu (il n’occupe pas tout l’écran). S’il est absent, l’interface reste affichée sans image cassée.

## 3. Arrière-plan

Placez votre image ici :

```text
assets/background.jpg
```

Si vous utilisez un PNG, nommez-le `assets/background.png`. Le script tentera d’abord le JPG, puis le PNG.

L’image est affichée en `background-size: cover` et `background-position: center` : elle remplit l’écran sans déformation. Des calques sombres (voile, dégradé, vignette, brume) sont ajoutés par-dessus pour garder le texte lisible.

## 4. Modifier les couleurs

Ouvrez `css/style.css` et éditez le bloc `:root` en haut du fichier :

```css
:root {
  --bg-fallback: #070605;
  --overlay-dim: rgba(4, 3, 2, 0.42);
  --gold: #b89a63;
  --gold-soft: #cbb48a;
  --ink: #e6d9c4;
  --ink-muted: #a89880;
  --logo-max-h: 148px;
  --bar-w: 34rem;
}
```

- `--gold` : ornements, filet de la barre, titres secondaires
- `--ink` : textes principaux et pourcentage
- `--overlay-dim` : assombrissement de l’image (montez la valeur si le fond est trop clair)
- `--logo-max-h` : hauteur maximale du logo

## 5. Modifier les textes

Ouvrez `js/loading.js` et éditez l’objet `CONFIG.texts` :

- `phases` : titre d’état (Dynasty RP, Téléchargement, …)
- `status` : phrase sous le titre
- `detail` : petite ligne sous la barre

Le nom du serveur et le nom de la carte sont remplis automatiquement par Garry’s Mod lorsqu’ils sont disponibles.

## 6. Modifier les animations

Toujours dans `css/style.css`, bloc `:root` :

```css
--fade-bg: 1.4s;
--fade-ui: 1.1s;
```

Les animations utiles :

| Effet              | Où le changer                                      |
| ------------------ | -------------------------------------------------- |
| Fondu d’entrée     | `@keyframes scene-in`, `stage-in`, `ui-in`         |
| Souffle du fond    | `@keyframes bg-breathe`                            |
| Brume              | `@keyframes mist-drift`                            |
| Poussière          | `@keyframes dust-rise` et `.dust span`             |
| Barre fluide       | `transition` de `.bar-fill`                        |

Pour tester le rendu dans un navigateur normal, ouvrez :

```text
index.html?preview=1
```

Ce mode **n’est pas utilisé en jeu**. Il rejoue une séquence d’exemples pour vérifier la composition. En conditions réelles, la barre suit uniquement les callbacks Garry’s Mod.

## 7. Ajouter une musique

1. Placez un fichier audio ici :

```text
assets/music/ambience.mp3
```

2. Dans `js/loading.js`, passez `music.enabled` à `true` :

```javascript
music: {
  enabled: true,
  src: "assets/music/ambience.mp3",
  volume: 0.32
}
```

La musique se lance automatiquement, sans bouton pour la couper. Le volume du jeu (`snd_musicvolume`) est appliqué s’il est transmis par `GameDetails`.

N’ajoutez pas de musique protégée par copyright.

## 8. Publier sur GitHub Pages

Le plus simple : le contenu de `loading-screen/` doit être **à la racine** du dépôt.

1. Créez un dépôt GitHub (public).
2. Envoyez `index.html`, `css/`, `js/`, `assets/` et `README.md`.
3. Settings → Pages → Source : **Deploy from a branch**.
4. Branche `main` (ou `master`), dossier `/ (root)`.
5. Attendez l’URL, du type :

```text
https://VOTRE-COMPTE.github.io/VOTRE-DEPOT/
```

Si le loading screen reste dans un sous-dossier `loading-screen/`, GitHub Pages ne le servira pas automatiquement (seuls `/` et `/docs` sont proposés). Dans ce cas, publiez uniquement le contenu de ce dossier, ou utilisez une Action GitHub.

### 32-bit / HTTPS

GitHub Pages force le HTTPS. L’ancien moteur **Awesomium** (GMod 32-bit) ne gère pas correctement ce TLS. Utilisez la branche **x86-64 Chromium** de Garry’s Mod (branche recommandée / par défaut sur Windows). Si des joueurs restent en 32-bit, hébergez la page en HTTP sur votre propre machine.

## 9. Relier l’URL au serveur Garry’s Mod

Dans `server.cfg` (ou `autoexec.cfg` serveur) :

```cfg
sv_loadingurl "https://VOTRE-COMPTE.github.io/VOTRE-DEPOT/"
```

L’URL doit se terminer par `/` si vous pointez un dossier, ou par `index.html`.

Paramètres optionnels fournis par GMod dans l’URL :

```cfg
sv_loadingurl "https://VOTRE-COMPTE.github.io/VOTRE-DEPOT/?steamid=%s&map=%m"
```

- `%s` → SteamID64 du joueur
- `%m` → nom de la carte

Côté client, l’écran personnalisé peut être désactivé avec `cl_enable_loadingurl 0`.

Redémarrez le serveur ou exécutez `changelevel` après modification.

---

## Ce que Garry’s Mod expose vraiment

Le loading screen **n’est pas** un navigateur qui interroge le jeu. C’est une page web dans un `DHTML`. GMod appelle des fonctions JavaScript **globales** (`window.*`) depuis `garrysmod/lua/menu/loading.lua`.

### Callbacks utilisés

| Fonction | Quand | Données |
| --- | --- | --- |
| `GameDetails(servername, serverurl, mapname, maxplayers, steamid, gamemode, volume, language, gamemodeNice)` | Une fois, après le chargement de la page | Nom du serveur, carte, joueurs max, SteamID, gamemode, volume musique, langue |
| `SetFilesTotal(total)` | Quand la table des fichiers à télécharger est connue | Nombre total d’entrées FastDL / Workshop listées |
| `SetFilesNeeded(needed)` | Souvent **une seule fois**, au moment où GMod découvre les fichiers manquants | Fichiers encore absents du disque |
| `DownloadingFile(fileName)` | À **chaque** fichier qui commence à télécharger | Chemin logique du fichier (`materials/...`, `models/...`) |
| `SetStatusChanged(status)` | Quand le statut n’est **pas** un téléchargement de fichier | Textes du type `Workshop Complete`, `Sending Client Info`, `Starting Lua...` |

### Pourcentage

Garry’s Mod **n’envoie pas de pourcentage**. La barre est calculée ainsi :

1. Phase **connexion** : 0–8 % tant qu’aucun téléchargement n’a commencé.
2. Phase **téléchargement** : 8–82 %, d’après `SetFilesTotal` / `SetFilesNeeded` et le nombre d’appels à `DownloadingFile`.
3. Phase **initialisation** : au moins 82 % sur `Workshop Complete`, `Sending Client Info`, `Mounting`, `Requesting Lua files`, etc.
4. Phase **presque prêt** : au moins 96 % sur `Starting Lua...`.
5. Phase **bienvenue** (100 %) : uniquement si un statut de fin explicite arrive (`Lua Started!`, `Fully connected`, …). **Ce signal n’existe pas de façon officielle.** Dans la pratique, GMod ferme l’écran pendant `Starting Lua...` et le dernier état réellement fiable est « Presque prêt ».

La progression **ne recule jamais**.

### Limitations importantes

- **Pas de callback de fin officiel.** L’écran est détruit quand le joueur entre en jeu (`OnDeactivate`).
- **`SetFilesNeeded(0)` n’est pas envoyé** dans le code source actuel : lorsque plus aucun fichier ne manque, GMod sort de la fonction sans appeler JavaScript. La fin du téléchargement se détecte via `SetStatusChanged`.
- **Les tout premiers statuts** (`Retrieving server info`, etc.) peuvent ne jamais arriver jusqu’à la page.
- **Souris désactivée** sur l’écran de chargement.
- **Aucune donnée inventée** hors `?preview=1`. Si GMod n’envoie rien, l’écran reste sur « Connexion au serveur... » à 0 %.

## Structure

```text
loading-screen/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── loading.js
├── assets/
│   ├── logo.png              ← à fournir
│   ├── background.jpg        ← à fournir
│   ├── fonts/                ← Cinzel + Cormorant Garamond (OFL)
│   └── music/
│       └── ambience.mp3      ← optionnel
└── README.md
```

Polices incluses localement : aucune requête vers Google Fonts. Le loading screen fonctionne hors ligne dès que la page et les assets sont chargés.

## Test rapide

- Ouvrir `index.html` dans un navigateur : composition statique, 0 %, pas d’erreur console.
- Ouvrir `index.html?preview=1` : parcours visuel des 5 états.
- Vérifier qu’il n’y a **pas de barre de défilement**.
- Après ajout de `logo.png` et `background.jpg`, recharger : les deux images doivent apparaître.
