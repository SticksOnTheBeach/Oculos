# Notes de reprise

Mémo destiné à une session d'assistant repartant de zéro sur ce projet.
Le code se lit tout seul ; ce fichier ne garde que ce qui **ne se devine pas**.

## Le projet

Portfolio de Mael (BUT Informatique, IUT du Limousin). Qwik + Qwik City,
Tailwind 4, TypeScript. Thème **clair**, glassmorphism, inspiré de camelon.app
mais en version claire et colorée.

Commandes : `npm run lint`, `npx tsc --noEmit -p tsconfig.json`,
`npx vite build`, `npm run fmt`.

## Pièges déjà payés — ne pas les refaire

### 1. `backdrop-filter` disparaît si on écrit le préfixe à la main

Ne **jamais** doubler `backdrop-filter` avec `-webkit-backdrop-filter` dans un
`@utility`. Lightning CSS y voit un doublon et ne garde que la préfixée, que
Chrome ignore : il ne reste plus aucun flou. On déclare la standard seule, il
ajoute le préfixe lui-même. (voir `glass` et `glass-dark` dans `global.css`)

### 2. Un fond opaque sur `<body>` masque les couches en z-index négatif

Ordre de peinture CSS : les enfants à z-index négatif passent **avant** les
fonds des descendants en flux. `<body class="bg-...">` recouvrait donc `Aurora`
(-z-20) et le canvas ASCII (-z-10). Le fond de page vit sur `<html>`, dans
`global.css`. Ne pas remettre de couleur de fond sur `<body>`.

### 3. Rayons concentriques

Pour qu'un écart paraisse constant entre un conteneur et son contenu :
`rayon intérieur = rayon extérieur − bordure − padding`. La bordure d'1 px du
verre compte. Attention : `--radius-card` **hérite**, donc un conteneur qui la
redéfinit la transmet à ses enfants.
À jour : plus rien à rendre concentrique dans les domaines, donc le
`rounded-[23px]` (= `32 − 1 − 8`) qu'on lit dans de vieilles captures n'a plus
d'objet.

En grand écran les tuiles se collent (`lg:gap-0`) et **n'arrondissent que les
coins qui donnent sur le vide**. Un coin reste carré dès qu'une autre tuile le
touche — **de côté comme en diagonale**. La diagonale est le cas qu'on oublie :
deux tuiles en diagonale ne partagent qu'un point, mais deux coins arrondis qui
s'y rejoignent creusent un losange de fond bien visible.

La règle vit dans `DOMAIN_CORNERS` (`index.tsx`), en `lg:rounded-<coin>-none`
par-dessus le `rounded-card` de la tuile. Si tu déplaces une tuile dans
`DOMAIN_POSITIONS`, **refais ses coins et ceux de tous ses voisins, diagonales
comprises.** En dessous de `lg` la grille change de forme : on garde `gap-2`
et des tuiles entièrement arrondies, les jointures y seraient fausses.

Au passage : le rognage de la mosaïque par `overflow-hidden` a été remplacé un
temps par un fondu `mask-image`, puis annulé. Le verre
(`glass frame rounded-card overflow-hidden`) rogne proprement aux coins
arrondis, il n'y a rien à masquer en plus.

### 3 ter. Quand l'écart dépasse le rayon, rien d'arrondi ne colle

Corollaire de la règle ci-dessus, et c'est le piège : si
`bordure + padding` est SUPÉRIEUR au rayon du conteneur, le rayon intérieur
calculé est négatif — autrement dit **aucun** élément arrondi ne peut garder
un écart constant, il faudrait qu'il soit carré.

C'était le cas des pilules Luminosité / Volume : carte en rayon 20, bordure 1,
padding 20, soit 21 px d'écart. Les pilules à 26 px s'écartaient d'une dizaine
de pixels dans les coins. Il n'y a que deux vraies sorties : rendre l'intérieur
carré, ou arrondir davantage le conteneur. Retenu : carte à 32, padding à 12,
pilules à 19.

### 4. Qwik — réactivité et événements

- Une **fonction auto-invoquée dans le JSX** (`{(() => {...})()}`) n'est pas
  traitée comme une lecture réactive : le bloc ne se re-rendait jamais.
  Résoudre la valeur dans le corps du composant.
- `mouseenter` / `mouseleave` **ne remontent pas** et Qwik délègue au document :
  utiliser `onMouseOver$` / `onMouseOut$` (avec un test sur `relatedTarget`).
- Éviter de piloter par signal un composant qui possède un canvas WebGL : un
  re-rendu peut recréer l'élément hôte et perdre le contexte. Manipuler le DOM
  à la main dans ces cas (voir `drone-model.tsx`).
- En développement, Qwik injecte `[data-qwik-cls]::after { background: red }`.
  Si un utilitaire maison utilise aussi `::after` avec un `inset`, le badge
  devient un aplat rouge plein écran. D'où `frame` qui utilise `::before`.

### 5. La page est un hub, pas une pile de sections

Tout tient dans **une** grille de 12 colonnes dans `src/routes/index.tsx` :
plus d'entêtes « 02 · DOMAINES » avec pastille et filet, chaque bloc est une
tuile qui porte sa propre étiquette (le `label` de `BentoCard`). Les ancres de
la navigation (`#profil`, `#domaines`, `#projets`, `#parcours`, `#contact`)
sont posées sur les tuiles concernées — les déplacer casse le menu.

### 6. `h-full` dans une carte qui a une étiquette : déborde en silence

`BentoCard` pose l'étiquette (`label`) et le contenu comme deux enfants de la
même boîte. Un contenu en `h-full` vaut donc 100 % de la carte **entière**, et
non de la place qui reste sous l'étiquette : il dépassait par le bas d'exactement
la hauteur de l'étiquette, et `overflow-hidden` le rognait sans rien dire. Ça
coupait la date de l'horloge et collait le bas de « À propos » au bord.

La carte est maintenant en `flex flex-col`. Un contenu qui doit la remplir
prend `min-h-0 flex-1`, **jamais `h-full`**. Le `min-h-0` compte : sans lui un
élément flex refuse de passer sous la taille de son contenu.

### 7. Grille CSS : le placement automatique suit l'ordre du DOM

Le curseur de placement avance dans l'ordre des enfants. Une tuile large
glissée trop tôt ne tient pas dans les colonnes qui restent sur la rangée en
cours, et repousse tout d'une rangée entière. Déjà payé une fois : un bloc de
7 colonnes écrit avant « À propos » (5 colonnes, 2 rangées) envoyait ce
dernier une rangée trop bas. Vérifier la page en entier après tout
réordonnancement de la grille.

### 8. Tester le rendu

`vite preview` garde en mémoire le bundle SSR chargé au démarrage : après un
`vite build`, il sert un hash CSS périmé (404, page sans styles). **Toujours
redémarrer le serveur après un build.**

Chrome headless avec `--virtual-time-budget` **fige les animations CSS** : une
capture peut montrer un élément à mi-transition et `getComputedStyle().opacity`
renvoie alors la valeur de départ. Ne pas en conclure à un bug. Vérifier en
retirant temporairement l'animation.

`backdrop-filter` ne se rend pas toujours en headless : juger le verre dans un
vrai navigateur. Le WebGL et les canvas non plus — en headless la mosaïque
n'est qu'un aplat dégradé, ce n'est pas un bug.

`IntersectionObserver` ne se déclenche pas de façon fiable sous
`--virtual-time-budget` : une animation conditionnée au défilement (la bande
ASCII) peut rester à son état initial d'une capture à l'autre sans que rien ne
soit cassé. Pour la vérifier, allonger temporairement sa durée et capturer à
mi-parcours.

Chrome headless scrolle mal sur les ancres (`/#domaines`) : la capture part
souvent au mauvais endroit. Plus fiable : capturer la page entière avec une
grande `--window-size`, puis recadrer en réaffichant le PNG dans une page
`<img>` décalée en `top: -Npx`. `sips --cropOffset` est ignoré.

## Choix assumés

- **Latice** : JavaFX ne tourne pas dans un navigateur. `src/lib/latice/engine.ts`
  est un portage fidèle de `Referee.java` (`~/Desktop/LaticeSAE2`). Un écart
  volontaire : `roundCount` n'est jamais incrémenté dans le Java, donc la fin
  par cycles ne se déclenchait jamais — on incrémente ici.
- **Drone FPV flou, c'est voulu.** `drone-model.tsx` pose trois couches
  d'aura (halo froid large, cœur chaud serré, ombre de contact) et un
  `blur-[1.5px]` sur le modèle, pour qu'il appartienne à son halo au lieu de
  s'y découper. Au-delà de ~2 px il devient illisible : c'est le seul réglage
  à toucher. Même principe que la F1 de `car-model.tsx`, en plus serré.
- **Animation de lancement** : navigation dans le même onglet. `window.open`
  après 850 ms d'animation n'est plus rattaché au geste utilisateur et se fait
  bloquer de façon imprévisible.
- **Modèles 3D** : les `.glb` d'origine pesaient 35,8 Mo (F1) et 6,2 Mo (drone).
  Retextureés et repackés via `sharp`. La F1 reste à 7,5 Mo, tout en géométrie
  (249 k triangles) : la réduire demanderait `gltf-transform` (simplify +
  meshopt), dont l'installation réseau a été refusée.

## Tests

`tests/latice.test.ts` — 32 vérifications du moteur de Latice. Pas de lanceur
installé ; voir `tests/README.md` pour la commande (esbuild + node).

## Performance — ce qui est déjà fait, et pourquoi

- **Les deux scènes 3D se chargent au repos** (`requestIdleCallback`, repli
  `setTimeout`). Sans ça, three.js partait AVANT le premier rendu : mesuré à
  184 ms contre 272 ms pour le FCP, parce que la carte « Hors écran » est
  au-dessus de la ligne de flottaison en 1440×900. Après report : 327 ms
  contre 324 ms. Les deux annulent leur report au `cleanup`.
- **Garde `navigator.connection`** sur les deux : en `saveData` ou en 2G, on
  ne télécharge pas les `.glb` du tout. Les auras CSS restent, rien ne casse.
- **`matrix-dots` reste en JPEG, exprès.** C'est un motif de points à haute
  fréquence : en webp q82 il passe de 325 à 346 Ko. Les quatre autres visuels
  de `public/widgets` y gagnent (592 → 474 Ko au total), eux sont en webp.
  Les `.jpg` d'origine sont gardés sur le disque, il n'y a pas de Git.
- Les boucles qui tournent en continu sont déjà bridées : `ascii-background`
  à ~11 i/s et en redessin partiel, `car-model` à 30 i/s avec arrêt sur
  `document.hidden`, `pixel-bloom` et `ascii-word` coupés hors écran.
  Inutile d'y revenir.

### Pistes non prises

- `public/stack/linux.svg` : 193 Ko (75 Ko gzip), soit 80 % du poids de TOUTES
  les icônes de la stack. C'est un vrai vectoriel (Tux officiel, des centaines
  de dégradés), pas un bitmap tracé. Un Tux simplifié tomberait à ~3 Ko.
- `public/models` pèse 9,3 Mo, dont 7,8 pour la F1 — géométrie pure
  (249 k triangles) vue à travers un `blur(7px)`. Il faut `gltf-transform`
  (simplify + meshopt) pour y toucher.
- `matrix-dots.jpg` fait 736×1308 pour 325 Ko : à redimensionner si la tuile
  qui l'affiche est nettement plus petite.
- `src/components/widgets/drone-wireframe.tsx` n'est importé nulle part. Non
  supprimé faute de Git, et sans coût au bundle puisqu'il n'est pas importé.

## Restes à faire

- `url` vide pour Auris, SAOE et Side Notch dans `src/data/projects.ts` :
  l'animation de lancement n'a nulle part où aller pour eux.
- `src/components/widgets/drone-wireframe.tsx` n'est plus utilisé (remplacé par
  `drone-model.tsx`). Pas supprimé : le projet n'est pas sous Git.
- `src/data/stack.ts` n'est pas formaté (préexistant, jamais touché).
- La bascule de la mosaïque fait pixels ⇄ nébuleuse, faute d'images fournies.
- Auris et SAOE n'ont pas de capture : l'accordéon retombe sur sa fiche
  "terminal". Les captures de MAM, Latice et Side Notch sont recadrées depuis
  `les attendus/projet` (sharp, 1280×800, webp q82).
- `domains[].items` dans `src/data/projects.ts` n'est plus affiché : le
  panneau qui s'ouvrait au survol d'une tuile a été retiré. Les tuiles sont
  désormais décoratives. Les données restent en place, à recaser.
- L'heure est volontairement à trois endroits : la tuile `Clock`, l'heure
  verticale de la mosaïque (`MosaicTime`) et le bandeau de bas d'écran
  (`StatusBar`). C'est un choix, pas un oubli.
- Pas de dépôt Git. Sauvegardes : `~/Downloads/portfolio3-backup-*.tar.gz`.
