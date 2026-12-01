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
/** Horodatage du dernier relevé, pour lisser en SECONDES et non par image. */
let dernierReleve = 0;

/**
 * Volume du lecteur, 0 → 1, publié par le widget Musique.
 *
 * L'analyseur voit déjà un signal atténué par le volume, mais la détection
 * d'attaque se fait par écart à une moyenne glissante : elle est donc en
 * grande partie auto-normalisée, et un morceau joué bas déclenchait des
 * battements aussi francs qu'à fond. Ce facteur rend le réglage explicite.
 */
let volumeLu = 0.7;

export function definirVolumeLecteur(pct: number): void {
  volumeLu = Math.max(0, Math.min(1, pct / 100));
}

export function volumeLecteur(): number {
  return volumeLu;
}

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

/**
 * Fait passer un `<audio>` par l'analyseur.
 *
 * `createMediaElementSource` ne peut être appelé qu'UNE fois par élément, et
 * il détourne le son : si le contexte reste suspendu, la piste devient muette.
 * D'où le `resume()` et le garde-fou.
 */
export function brancherMedia(audio: HTMLAudioElement): void {
  const c = contexte();
  if (!c || !analyseur || media) return;
  try {
    media = c.createMediaElementSource(audio);
    media.connect(analyseur);
  } catch {
    media = null; // déjà branché ailleurs : on laisse le son passer en direct
    return;
  }
  if (c.state === "suspended") void c.resume();
}

/**
 * L'attaque des basses sur la dernière image : 0 quand rien ne bouge, 1 sur un
 * coup franc. C'est l'écart au fond glissant qui est renvoyé, pas le niveau
 * absolu — un grave continu ne doit pas déclencher de battement, seule une
 * frappe compte.
 */
export function frappeBasses(): number {
  if (!analyseur || !spectre) return 0;
  analyseur.getByteFrequencyData(spectre);
  let somme = 0;
  for (let i = 1; i <= 6; i++) somme += spectre[i]; // ~47 Hz → ~280 Hz
  const niveau = somme / (6 * 255);

  // La constante de temps est en SECONDES, pas par image. La bande ASCII
  // dessine à 7 i/s au repos et à 60 pendant un battement : un facteur fixe
  // par image faisait varier la sensibilité du simple au décuple selon la
  // cadence, et le détecteur se calait sur n'importe quoi.
  const t = performance.now();
  const dt = dernierReleve ? Math.min(0.25, (t - dernierReleve) / 1000) : 0.016;
  dernierReleve = t;

  const attaque = Math.max(0, niveau - fond);
  fond += (niveau - fond) * (1 - Math.exp(-dt / 0.35)); // ~350 ms de mémoire

  // L'attaque donne le coup sec, le niveau entretient une respiration de
  // fond : sans ce second terme, une basse continue et bien pleine ne
  // produirait rigoureusement rien.
  return Math.min(1, attaque * 5 + niveau * 0.25);
}
