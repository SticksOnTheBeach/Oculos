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

### 4. Qwik — réactivité et événements

