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
