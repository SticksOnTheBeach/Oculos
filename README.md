# Portfolio — Mael

Portfolio en « bento grid », en Qwik City avec TypeScript et Tailwind v4.

## Lancer le projet

```bash
npm install
npm run dev        # http://localhost:5173
```

## Modifier le contenu

Tout le texte est dans `src/data/`. Tu n'as pas besoin de toucher aux composants.

| Fichier | Ce qu'il contient |
| --- | --- |
| `src/data/profile.ts` | Nom, phrase d'accroche, à propos, liens, photo, CV, frise du parcours, phrases du bloc « glitch » |
| `src/data/projects.ts` | Les projets de l'accordéon (`projects`) et les 5 cartes de domaine (`domains`) |
| `src/data/stack.ts` | Les logos de la stack (icônes du paquet `simple-icons`) |

À compléter (cherche `TODO`) :

- **Email, LinkedIn** : les liens vides sont masqués. Sans email, le bouton « Me contacter » ouvre ton GitHub.
- **Photo** : mets `public/me.jpg`, puis écris `photo: "/me.jpg"`. Sinon le « M » en pixels s'affiche à la place.
- **CV** : mets `public/cv.pdf`, puis écris `cv: "/cv.pdf"`.
- **Captures de projets** : mets `public/projects/auris.png`, puis ajoute `screenshot: "/projects/auris.png"` au projet. Sinon une fiche façon terminal est générée.
- **Liens de projets** : ajoute `url: "https://github.com/..."` au projet. Un bouton « Voir le projet » apparaît.
- **Années** de la frise (`timeline`) : à vérifier.

## Heatmap GitHub

Sans token, la carte affiche seulement le nombre de dépôts publics, sur une grille vide.

Pour avoir la vraie heatmap :

1. GitHub → Settings → Developer settings → Fine-grained tokens → nouveau token, **sans aucune permission en plus** (lecture publique seulement).
2. `cp .env.example .env` puis colle le token.

Le token n'est lu que dans le `routeLoader$` de `src/routes/index.tsx`, qui tourne sur le serveur. Il n'arrive jamais dans le navigateur. La réponse est gardée en cache une heure (`src/lib/github.ts`).

## Organisation

```
src/
  data/                      ← ton contenu
  lib/color.ts               ← calcul HEX / RGB / HSL / HSV / CMYK des cartes
  lib/github.ts              ← appel API GitHub (serveur uniquement)
  components/
    bento/bento-card.tsx     ← la carte en verre de base
    background/
      ascii-background.tsx   ← fond de caractères qui changent
      pixel-bloom.tsx        ← nuages de pixels derrière les domaines
    sections/
      nav.tsx, hero-card.tsx, domain-card.tsx, project-accordion.tsx
    widgets/
      clock.tsx, github-heatmap.tsx, stack-grid.tsx,
      timeline.tsx, glitch-text.tsx, drone-wireframe.tsx
  routes/index.tsx           ← la page (assemble tout)
  global.css                 ← polices, utilitaires `glass`, `font-display`, `text-vertical`
```

Les animations (canvas, horloge, texte glitch) utilisent `useVisibleTask$`, donc elles ne démarrent que dans le navigateur. Elles s'arrêtent hors écran et respectent `prefers-reduced-motion`.

## Mettre en ligne (VPS)

L'adaptateur Node est déjà installé :

```bash
npm run build
GITHUB_TOKEN=xxx PORT=3000 npm run serve
```

Sur le VPS, lance-le avec pm2 (ou un service systemd) derrière Nginx en reverse proxy, avec HTTPS via Let's Encrypt.
