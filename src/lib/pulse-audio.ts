/**
 * Un seul `AudioContext` pour toute la page, avec un analyseur inséré juste
 * avant la sortie. Tout ce qui joue y passe — la synthèse du lecteur comme les
 * pistes fichier — donc n'importe quel composant peut lire le niveau des
 * basses sans savoir d'où vient le son.
 *
 * État de module et non signal Qwik : c'est relu à chaque image d'animation,
 * un signal provoquerait un rendu par image.
 */
let ctx: AudioContext | null = null;
let analyseur: AnalyserNode | null = null;
let spectre: Uint8Array | null = null;
let media: MediaElementAudioSourceNode | null = null;

/** Moyenne glissante des basses, qui sert de référence pour détecter l'attaque. */
let fond = 0;
/** Le contexte partagé, créé au premier appel. `null` si Web Audio manque. */
export function contexte(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  analyseur = ctx.createAnalyser();
  // 1024 points : ~47 Hz par case à 48 kHz, assez fin pour isoler le grave
  // sans payer une FFT inutilement large à chaque image.
  analyseur.fftSize = 1024;
  analyseur.smoothingTimeConstant = 0.55;
  spectre = new Uint8Array(analyseur.frequencyBinCount);
  analyseur.connect(ctx.destination);
  return ctx;
}

/** Le nœud où brancher une source pour qu'elle soit analysée. */
export function entree(): AudioNode | null {
  contexte();
  return analyseur;
}

