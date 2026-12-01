# Tests

## Moteur de Latice

`latice.test.ts` vérifie les règles portées depuis le Java : plateau, premier
coup au centre, adjacence, voisin discordant, barème de points, bonus soleil,
achat de coup, fin par cycles, IA, et une partie complète qui doit se terminer.

Il n'y a pas de lanceur de tests installé dans le projet. On le compile et on
l'exécute avec esbuild, déjà présent comme dépendance de Vite :

```bash
npx esbuild tests/latice.test.ts --bundle --platform=node --format=esm \
  --outfile=/tmp/latice.test.mjs && node /tmp/latice.test.mjs
```

Sortie attendue : `32 réussis, 0 échoués`.
