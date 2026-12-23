# Site portfolio d'Ilyana El Mendili

Site personnel d'Ilyana El Mendili, statisticienne à Genève. Il est statique (HTML, CSS et JavaScript, sans framework ni étape de build) et hébergé gratuitement sur GitHub Pages, à l'adresse https://elmilyana.github.io (le dépôt GitHub est sur le compte `elmilyana`).

- Anglais par défaut : `index.html`.
- Français : `fr/index.html`.
- Réponds à Ilyana en français.

## Règles de contenu (à respecter à chaque modification)

1. **Confidentialité de l'employeur actuel.** Le nom de l'entreprise où travaille Ilyana n'apparaît nulle part dans les fichiers publiés, ni dans le texte, ni dans les images, les vidéos, les noms de fichiers ou les métadonnées. On écrit « une entreprise pharmaceutique spécialisée dans les biosimilaires » (en anglais : « a pharmaceutical company specialising in biosimilars »). Le nom réel n'apparaît que dans `notes/`, qui n'est pas publié.
2. **Aucune donnée interne.** Aucune donnée, capture d'écran ou nom de produit de l'employeur, même floutés. Pour la Stability App : aucun nom interne d'outil, aucune mention de l'organisation, uniquement des données de test. La FICR (IFRC en anglais) peut être nommée, et ses données FDRS sont publiques.
3. **Coordonnées.** Ni adresse postale ni numéro de téléphone. L'e-mail suffit : ilyana.elmendili@gmail.com. Les boutons « E-mail » copient l'adresse au lieu d'ouvrir la messagerie.
4. **Rien d'invérifiable.** Pas de jauges de niveau du type « R 90 % ».
5. **Cohérence.** Les dates et les intitulés de poste doivent rester identiques partout : CV, LinkedIn et site.
6. **Écriture.**
   - Première personne (« je », « I »).
   - Pas de point médian, nulle part.
   - Apostrophes typographiques (’).
   - En français, une espace insécable avant « : », « ? » et « ! ».
7. **Couleurs.**
   - Pas de jaune ; utiliser du gris ou du bleu.
   - Pas de teintes rouges dans les dégradés.
   - Les dégradés reprennent les verts et les bleus de la photo de l'arbre.
8. **Deux langues.** Toute modification de texte ou de structure se fait dans `index.html` **et** dans `fr/index.html`, avec la même structure HTML dans les deux fichiers.

## Structure

```
index.html              page anglaise
fr/index.html           page française (chemins en ../assets/...)
assets/css/style.css    tous les styles, responsive en fin de fichier (mobile : max-width 820px)
assets/js/main.js       tous les scripts (un seul fichier, sections commentées)
assets/img/             photo d'Ilyana, vignettes des projets, photo de l'arbre
assets/video/           vidéos des tableaux de bord (mp4 + image d'aperçu jpg)
assets/cv/              CV en PDF (EN et FR)
assets/docs/            mémoire de master et diapositives (PDF)
projects/stability-app/data/   fichiers Excel de démonstration, téléchargeables depuis le site
```

Fichiers et dossiers **non publiés** (voir `.gitignore`) :
- `private/stability-app/` : code R Shiny de la Stability App, pour la déployer sur shinyapps.io.
- `notes/` : textes à coller sur LinkedIn.
- `.build/` : sources HTML des CV et images d'origine.
- Les fichiers `.docx` et les captures d'écran.

Le dépôt GitHub est public, puisque GitHub Pages est gratuit pour les dépôts publics. Tout ce qui n'est pas dans `.gitignore` est donc visible par tout le monde, ce fichier compris. Avant d'ajouter un fichier, vérifie qu'il peut être public.

## Sections de la page

Dans l'ordre :

1. **En-tête.** Navigation en pastilles, avec la pastille de la section courante en surbrillance. À droite, le changement de langue et un bouton « Contact ».
2. **Accueil (`.hero`).**
   - Deux blocs en verre dépoli :
     - `.id-who` : photo, nom, heure de Genève en direct ;
     - `.id-about` : bio, boutons CV, LinkedIn et E-mail, et préavis.
   - Derrière, un graphe animé en points (`<canvas>`) qui réagit à la souris, et des taches de dégradé (`.hero-blob`).
3. **Projects / Projets.**
   - À gauche, des filtres par outil (boutons `data-skill`). Sur mobile, ils sont repliés derrière un bouton.
   - À droite, des cartes de projet dépliables (`article.pcard`).
4. **Experience / Parcours.** Cartes dépliables (`article.row-card`).
5. **Skills / Compétences.** Une liste `dl.skills`, reprise du CV.
6. **About / À propos.** Texte avec « Read more » / « Lire la suite », et photo de l'arbre.
7. **Contact.**

En fond de page, des touches de dégradé (`.page-glow`) défilent plus lentement que le contenu.

## Recettes

**Ajouter un projet.**
- Copier un `<article class="card pcard">` existant dans les deux langues, puis adapter :
  - l'`id` ;
  - le libellé ;
  - le titre ;
  - la ligne de résumé ;
  - la vignette ;
  - les étapes (`dl.steps`) ;
  - les boutons.
- `data-skills` liste les clés des filtres concernés, séparées par des espaces (par exemple `"r shiny regression"`). Ces clés doivent exister dans les boutons `data-skill` des filtres.
- Un filtre sans aucun projet affiche automatiquement « Coming soon » / « À venir ».
- Pour une vidéo à la place d'une image, mettre `data-video="assets/video/xxx.mp4"` sur `.thumb`, avec une image d'aperçu jpg.

**Ajouter une vidéo.**
- Compresser avec ffmpeg, en visant moins de 5 Mo, en H.264 et sans son : `ffmpeg -i entree.mov -an -vcodec libx264 -crf 26 -preset slow -movflags +faststart -vf "scale=1600:-2" sortie.mp4`.
- Extraire une image d'aperçu : `ffmpeg -ss 1 -i sortie.mp4 -frames:v 1 -q:v 3 sortie.jpg`.

**Mettre à jour le CV.**
- Remplacer `assets/cv/CV_Ilyana_ElMendili_EN.pdf` et `assets/cv/CV_Ilyana_ElMendili_FR.pdf` en gardant les mêmes noms de fichiers.
- Les sources HTML des CV sont dans `.build/`.
- Vérifier que les dates et les intitulés restent identiques sur le site et sur LinkedIn.

**Contenus encore à fournir (système « To do »).**
- Un élément marqué `data-todo="…"` est surligné en bleu.
- Un compteur en bas à gauche (« To do » / « À fournir ») indique combien il en reste.
- Il reste un élément : le lien de la Stability App sur shinyapps.io, sur le bouton « Open the app » / « Ouvrir l'application ».
- Quand le lien est connu, mettre l'URL dans `href` (avec `target="_blank" rel="noopener"`) et retirer `data-todo`, dans les deux langues.
- Quand il ne reste plus aucun `data-todo`, supprimer complètement le système :
  - le bouton `.todo-toggle` dans les deux pages HTML ;
  - la section « Maquette : contenus à fournir » de `main.js` ;
  - la section « Contenus manquants (maquette) » et les variables `--todo*` de `style.css`.

## Prévisualiser

- Serveur local : `python3 -m http.server 4173` depuis la racine du projet, puis ouvrir http://localhost:4173. La configuration « site » de `.claude/launch.json` fait la même chose.
- Après une modification de CSS ou de JS, recharger sans cache, car le navigateur garde souvent l'ancienne version.
- `?t=8000` dans l'URL avance l'animation de l'accueil de 8 secondes, ce qui est pratique pour les captures.

## Vérifier avant de publier

- Ouvrir les deux langues, sur ordinateur (1440 px et 1024 px) et sur mobile (375 px).
- Aucun défilement horizontal sur mobile (`document.documentElement.scrollWidth` égal à la largeur de l'écran).
- Aucune erreur dans la console.
- Rechercher dans les fichiers publiés le nom de l'employeur (il est dans `notes/`) et le point médian « · » : aucun résultat ne doit sortir.
- Les liens vers les PDF, les vidéos et les fichiers Excel fonctionnent.

## Publier

- La branche `main` du dépôt `elmilyana.github.io` est servie par GitHub Pages.
- Publier, c'est : `git add -A`, `git commit -m "…"`, `git push`. Le site se met à jour en une à deux minutes.
- Avant chaque commit, lire `git status` pour s'assurer qu'aucun fichier privé n'est ajouté.
