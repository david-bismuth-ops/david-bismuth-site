# david-bismuth.com

Reconstruction statique du site Readymag (octobre 2026) : même identité (fond `#c7c7c1`, typographie blanche, grille de vidéos en boucle, nom de la marque au survol, lecture plein écran), sans abonnement ni dépendance à Readymag.

Aucun outil à installer : ce sont des fichiers HTML/CSS/JS à déposer tels quels sur n'importe quel hébergeur statique.

## Structure

```
index.html            accueil : un projet par écran (façon aocprod.com), molette / flèches / glisser
projects/index.html   showreel + les 16 films (vue grille ou index) + lecteur audio
other/index.html      redirige l'ancienne page vers /projects/
games/index.html      jeu vidéo (GRAB GRAB, Ravenswatch)
about/index.html      à propos
cv/                   CV global EN et FR (sans téléphone), liés dans le pied de page et sur About
welcome/              redirige l'ancienne adresse /welcome/ vers l'accueil
assets/style.css      toute la mise en page (mesures reprises de la maquette Readymag en 1920 px)
assets/site.js        aperçus vidéo, lecture plein écran, lecteur audio
assets/fonts/         Inter Tight (équivalent libre d'Aktiv Grotesk)
media/                aperçus muets (*.mp4), posters (*.jpg), films avec son (*-full.mp4), musiques (*.mp3)
```

## Ajouter ou modifier un projet

Tous les films sont hébergés sur le site (plus besoin de Vimeo). Dans `projects/index.html` ou `other/index.html`, copier un bloc `<a class="tile">` :

```html
<a class="tile" href="../media/marque-full.mp4" data-film="../media/marque-full.mp4"
   data-credit="music produced under the supervision of BRUIT" aria-label="Marque — Campagne">
  <video data-preview src="../media/marque.mp4" poster="../media/marque.jpg" muted loop playsinline preload="none"></video>
  <span class="tile-label" aria-hidden="true">MARQUE</span>
</a>
```

- `media/marque-full.mp4` : le film avec le son, lu en plein écran. Viser 1280 px de large en H.264 + AAC, et rester sous 50 Mo, car GitHub refuse les fichiers de plus de 100 Mo.
- `media/marque.mp4` : l'aperçu muet de la grille, d'environ 12 s en 960 px. Viser moins de 1 Mo.
- `media/marque.jpg` : l'image affichée avant le chargement de l'aperçu.
- `data-portrait` pour un film vertical (9:16).
- `data-credit` : la mention affichée sous le film (facultatif).

Les films ont été ré-encodés en 1280 px depuis les téléchargements Vimeo (`~/Downloads`), et Klara depuis le master du disque Storage. Le son est copié tel quel, sans ré-encodage. Coltesse vient du fichier Readymag.

## Mise en ligne gratuite : GitHub Pages

1. Sur github.com, créer un dépôt **public** (ex. `david-bismuth-site`).
2. Dans ce dossier :
   ```bash
   git init && git add . && git commit -m "Site david-bismuth.com"
   git branch -M main
   git remote add origin https://github.com/<ton-compte>/david-bismuth-site.git
   git push -u origin main
   ```
3. Dans le dépôt, aller dans **Settings → Pages**. Choisir la source *Deploy from a branch*, puis `main` et `/ (root)`. Vérifier ensuite le site sur `https://<ton-compte>.github.io/david-bismuth-site/`. Le jour de la bascule, mettre `david-bismuth.com` dans *Custom domain* : GitHub ajoute alors lui-même un fichier `CNAME` au dépôt (faire `git pull` avant la modification suivante).
4. Chez **OVH**, dans *Domaines → david-bismuth.com → Zone DNS* :
   - supprimer l'enregistrement `A` de `david-bismuth.com` qui pointe vers Readymag (`54.194.41.141`), ainsi que celui de `www` ;
   - ajouter 4 enregistrements `A` pour `david-bismuth.com` : `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` ;
   - ajouter un `CNAME` : `www` → `<ton-compte>.github.io.` ;
   - **ne pas toucher** aux `MX` ni au `TXT` SPF (la messagerie OVH).
5. Après la propagation DNS (de quelques minutes à quelques heures), cocher **Enforce HTTPS** dans Settings → Pages.
6. Résilier Readymag **seulement une fois** le nouveau site en ligne sur le domaine.

Pour mettre à jour le site ensuite : modifier les fichiers, puis lancer `git add . && git commit -m "…" && git push`. Le site se met à jour en environ une minute.

### Alternative sans git : Cloudflare Pages

Sur dash.cloudflare.com, ouvrir *Workers & Pages → Create → Pages → Upload assets*, puis glisser ce dossier. La bande passante est illimitée. Pour utiliser `david-bismuth.com`, il faut faire passer les serveurs DNS du domaine d'OVH à Cloudflare.

## Police d'origine (facultatif)

L'original utilise **Aktiv Grotesk**, une police Adobe Fonts. Avec un abonnement Creative Cloud, crée un projet web sur fonts.adobe.com avec Aktiv Grotesk (300, 500, 700), autorise le domaine, puis colle la ligne `<link rel="stylesheet" href="https://use.typekit.net/xxxxxxx.css">` dans le `<head>` de chaque page. Le CSS l'utilise automatiquement. Sans ce kit, c'est Inter Tight qui s'affiche.

## Tester en local

```bash
python3 -m http.server 8765
```
Ouvrir ensuite http://localhost:8765.

## Mettre à jour le CV

Remplacer `cv/David-Bismuth_CV_EN.pdf` (et `_FR`) par le nouveau PDF en gardant **le même nom de fichier**, puis faire `git add . && git commit -m "CV" && git push`.

## Vidéo GRAB GRAB

`media/grab-grab-full.mp4` vient de la capture « grab_sound » (Drive). Le son de la capture était à −51,6 LUFS, il a été remonté de +33 dB avec un limiteur (résultat : −18,9 LUFS).

## Showreel

`media/showreel-full.mp4` est un premier jet d'1 min 19, monté automatiquement : 13 extraits de 6,5 s (ZLAN pour ZQSD Production en 2e, Myrrhe pour Kalaïd en 3e), choisis sur les passages les plus intenses de chaque film, avec des fondus de 0,5 s et un niveau aligné (−16 LUFS). Les noms qui s'affichent pendant la lecture viennent de l'attribut `data-chapters` de la tuile `tile-reel`, au format `[début en secondes, nom]`. Pour le remplacer par ton propre montage, exporte-le en 1280×720 H.264 + AAC sous le même nom et mets à jour `data-chapters`, ainsi que la durée (`data-duration`).

## Son au survol

Les aperçus (`media/<projet>.mp4`, 12 s) ont maintenant une piste son, alignée à −18 LUFS. Le bouton « sound off / on » de l'en-tête (pages projects et games) fait entendre la musique du film survolé. Il est masqué sur téléphone, où le survol n'existe pas. Pour un nouveau projet, fabrique l'aperçu avec le son.

## Accueil : un projet par écran

Chaque `<section class="slide">` de `index.html` est un écran, dans l'ordre du défilement. Le grand titre se trouve dans `.st-big`, la ligne en dessous dans `.st-sub`. Le film lu (en muet, avec le son si « sound on ») est donné par `data-src` : c'est une boucle légère `media/<projet>-home.mp4` (20 s, 1280 px, son à −18 LUFS, 1,5 à 4,5 Mo ; 36 s pour le showreel), et non le film complet, réservé au plein écran (`data-film`). Sur téléphone, c'est l'aperçu `media/<projet>.mp4` qui est lu. Pour un nouveau projet, fabrique aussi sa boucle `-home`. Pour un film vertical ou carré, ajouter la classe `is-fit` et `style="--poster: url('/media/<projet>.jpg')"` (fond flou). Un clic ouvre le film en plein écran avec le son.

## Pages projet

Chaque projet a sa propre page (`projects/<page>/`), avec le film, le rôle, un court texte en anglais et en français, et des liens vers le projet précédent et le suivant. Ces pages sont **générées** à partir de `data/projects.json` : ne pas les modifier à la main.

Pour ajouter les crédits (année, agence, réalisateur) ou corriger un texte :
1. Remplir les champs `client`, `year`, `agency`, `director` (ou modifier `description_en` / `description_fr`) dans `data/projects.json`. Les champs remplis s'affichent automatiquement.
2. Lancer `python3 tools/build_project_pages.py`, qui réécrit les pages et met à jour `sitemap.xml`.
3. Faire `git add . && git commit -m "Crédits" && git push`.

Pour un nouveau projet, ajouter une entrée dans le JSON, puis sa tuile dans `projects/index.html` (avec `data-page`) et son écran dans `index.html`.

## Vérifications avant mise en ligne (novembre 2026)

- **Mentions légales et confidentialité** : `mentions-legales/`, liée depuis la page About (« legal notice ») et À propos (« mentions légales »). Le site ne dépose aucun cookie : pas de bannière nécessaire. Le lecteur Bandcamp (page games) n'est chargé qu'au clic (`.bc-facade`), pour ne pas déposer de cookies tiers sans action du visiteur.
- **Un seul appel à l'action** : « get in touch » (« me contacter » en français), en gras, et « Have a project in mind? » en bas de chaque page projet.
- **Anti-spam** : l'adresse mail n'est jamais écrite dans le HTML. Les liens portent `data-mail="david-bismuth|outlook.fr"` et `site.js` assemble le `mailto:`. Sans JavaScript, le lien mène à la page About.
- **Partage** : `og:image` + `twitter:card` sur toutes les pages ; `favicon.ico` à la racine.
- **Page 404** : `404.html`, servie par GitHub Pages pour toute adresse inexistante (liens absolus obligatoires).

## Clic sur un projet

Un clic sur un projet (accueil, grille, vue index, page games) ouvre directement sa page, et le film y démarre (avec le son quand le navigateur l'autorise). Le lien « ← all projects » (« ← back » depuis l'accueil, « ← games » depuis games) ramène exactement à l'endroit quitté : même position dans /projects/, même écran sur l'accueil. L'état est gardé dans `sessionStorage` (`db-return`). Seul le showreel, qui n'a pas de page, s'ouvre encore dans le lecteur plein écran.

## Page non répertoriée (film pas encore sorti)

Dans `data/projects.json`, `"unlisted": true` donne une page à adresse secrète : `noindex`, pas de données structurées, pas de flèches vers les autres projets, absente du sitemap, de l'accueil et de la grille. Choisir un nom de page et de média impossible à deviner (ex. `adn-9e64b84355`). Attention : le dépôt GitHub est public, donc le fichier reste visible pour qui fouille le dépôt. Le jour de la sortie, retirer `unlisted`, renommer si besoin, puis ajouter l'écran d'accueil et la vignette.
