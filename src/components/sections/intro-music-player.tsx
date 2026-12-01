import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";
import {
  abonnerLecteur,
  basculerLecture,
  changerPiste,
  chercherPosition,
  formaterTemps,
  PISTES,
  reglerVolume,
} from "~/lib/music-player";

type Props = {
  /** `true` pendant le glissement vers le hub : le lecteur glisse avec l'intro. */
  glissement: boolean;
};

/**
 * Lecteur de musique façon écran verrouillé iPhone ("Now Playing") posé en bas
 * de la page d'intro : pochette, titre/artiste, ondes animées, barre de lecture
 * avec temps restant `-m:ss`, contrôles ⏮ ⏯ ⏭ et barre de volume.
 *
 * Branché sur le lecteur partagé (`music-player.ts`) : la musique continue sans
 * coupure quand on clique la flèche pour entrer dans le hub.
 */
export const IntroMusicPlayer = component$<Props>(({ glissement }) => {
  const index = useSignal(0);
  const lecture = useSignal(false);
  const temps = useSignal(0);
  const duree = useSignal(148);
  const volume = useSignal(65);
  const volTrackRef = useSignal<HTMLDivElement>();
  const volFillRef = useSignal<HTMLSpanElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- abonne le lecteur d'intro et gère le glisser volume natif 60-120 i/s
  useVisibleTask$(({ cleanup }) => {
    let enGlisser = false;

    const stop = abonnerLecteur((e) => {
      index.value = e.index;
      lecture.value = e.lecture;
      temps.value = e.temps;
      duree.value = e.duree;
      volume.value = e.volume;
      if (!enGlisser && volFillRef.value) {
        volFillRef.value.style.transition = "transform 120ms ease-out";
        volFillRef.value.style.transform = `scaleX(${(e.volume / 100).toFixed(4)})`;
      }
    });

    const track = volTrackRef.value;
    const fill = volFillRef.value;
    if (!track || !fill) {
      cleanup(stop);
      return;
    }

    let rect: DOMRect | null = null;
    let courant = volume.value;

    const maj = (clientX: number, drag: boolean) => {
      if (!rect || !rect.width) return;
      const ratio = Math.min(
        1,
        Math.max(0, (clientX - rect.left) / rect.width),
      );
      courant = ratio * 100;
      fill.style.transition = drag ? "none" : "transform 120ms ease-out";
      fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
      reglerVolume(courant, !drag);
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      enGlisser = true;
      rect = track.getBoundingClientRect();
      try {
        track.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      maj(e.clientX, true);
    };

    const onMove = (e: PointerEvent) => {
      if (!enGlisser) return;
      maj(e.clientX, true);
    };

    const relacher = () => {
      if (!enGlisser) return;
      enGlisser = false;
      rect = null;
      const arrondi = Math.round(courant);
      volume.value = arrondi;
      fill.style.transition = "transform 120ms ease-out";
      fill.style.transform = `scaleX(${(arrondi / 100).toFixed(4)})`;
      reglerVolume(arrondi, true);
    };

    track.addEventListener("pointerdown", onDown);
    track.addEventListener("pointermove", onMove);
    track.addEventListener("pointerup", relacher);
    track.addEventListener("pointercancel", relacher);

    cleanup(() => {
      stop();
      track.removeEventListener("pointerdown", onDown);
      track.removeEventListener("pointermove", onMove);
      track.removeEventListener("pointerup", relacher);
      track.removeEventListener("pointercancel", relacher);
    });
  });

  const piste = PISTES[index.value];
  const pct = Math.min(
    100,
    Math.max(0, (temps.value / (duree.value || 1)) * 100),
  );
  const restant = Math.max(0, duree.value - temps.value);

  return (
    <div
      class={[
        "pointer-events-none fixed inset-x-0 bottom-16 z-[45] flex justify-center px-4 transition-[transform,opacity] duration-[750ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:bottom-[4.5rem]",
        glissement
          ? "-translate-x-[100vw] opacity-0"
          : "translate-x-0 opacity-100",
      ]}
    >
      <section
        aria-label="Lecteur musique"
        class="pointer-events-auto relative w-full max-w-[390px] overflow-hidden rounded-[28px] border border-white/15 bg-white/[0.08] px-4 py-3.5 text-white shadow-[0_24px_70px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl"
      >
        {/* La pochette en fond du lecteur, floutée et assombrie.
            Pas de `-z-10` ici : contrairement à BentoCard, cette carte a son
            propre fond, et un enfant en z négatif passerait DERRIÈRE lui donc
            serait invisible. On empile donc à l'endroit, et le contenu est
            enveloppé dans un `relative` pour rester au-dessus. */}
        <img
          aria-hidden="true"
          src={piste.pochette}
          alt=""
          width={512}
          height={512}
          class="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl saturate-150"
        />
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 bg-black/55"
        />

        <div class="relative">
          {/* Ligne supérieure : pochette + titre / artiste + égaliseur ou AirPlay */}
          <div class="flex items-center gap-3">
            <div class="relative size-12 shrink-0 overflow-hidden rounded-[12px] border border-white/15 bg-black/60 shadow-md">
              <img
                src={piste.pochette}
                alt={piste.titre}
                width={96}
                height={96}
                class={[
                  "h-full w-full object-cover transition-transform duration-500 motion-reduce:transition-none",
                  lecture.value ? "scale-105" : "scale-100",
                ]}
              />
            </div>

            <div class="min-w-0 flex-1">
              <p class="truncate text-[15px] leading-snug font-semibold tracking-tight text-white">
                {piste.titre}
              </p>
              <p class="truncate text-xs text-white/60">{piste.artiste}</p>
            </div>

            <div
              aria-hidden="true"
              class="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80"
            >
              {lecture.value ? (
                <span class="flex h-3.5 items-end gap-[2px]">
                  <span class="h-2 w-[2px] animate-[bounce_0.75s_ease-in-out_infinite] rounded-full bg-white motion-reduce:animate-none" />
                  <span class="h-3.5 w-[2px] animate-[bounce_0.55s_ease-in-out_0.15s_infinite] rounded-full bg-white motion-reduce:animate-none" />
                  <span class="h-2.5 w-[2px] animate-[bounce_0.85s_ease-in-out_0.3s_infinite] rounded-full bg-white motion-reduce:animate-none" />
                  <span class="h-3 w-[2px] animate-[bounce_0.65s_ease-in-out_0.1s_infinite] rounded-full bg-white motion-reduce:animate-none" />
                </span>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="size-4"
                >
                  <path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1" />
                  <polygon
                    points="12 15 17 21 7 21 12 15"
                    fill="currentColor"
                  />
                </svg>
              )}
            </div>
          </div>

          {/* Barre de progression façon iOS Lock Screen + temps écoulé / restant */}
          <div class="mt-3.5">
            <button
              type="button"
              aria-label="Position dans la piste"
              onClick$={(e, el) => {
                const rect = el.getBoundingClientRect();
                chercherPosition((e.clientX - rect.left) / rect.width);
              }}
              class="group relative block h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-white/20"
            >
              <span
                style={{ width: `${pct.toFixed(1)}%` }}
                class="block h-full rounded-full bg-white/95 transition-[width] duration-300"
              />
            </button>
            <div class="mt-1 flex items-center justify-between font-mono text-[10px] text-white/50 tabular-nums">
              <span>{formaterTemps(temps.value)}</span>
              <span>-{formaterTemps(restant)}</span>
            </div>
          </div>

          {/* Contrôles ⏮  ▶/⏸  ⏭ */}
          <div class="mt-1 flex items-center justify-center gap-8">
            <button
              type="button"
              aria-label="Piste précédente"
              onClick$={() => changerPiste(-1)}
              class="cursor-pointer rounded-full p-2 text-white/85 transition hover:bg-white/10 hover:text-white active:scale-90"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" class="size-6">
                <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
              </svg>
            </button>

            <button
              type="button"
              aria-label={lecture.value ? "Mettre en pause" : "Lire la musique"}
              onClick$={() => basculerLecture()}
              class="flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:scale-105 hover:bg-white/25 active:scale-95"
            >
              {lecture.value ? (
                <svg viewBox="0 0 24 24" fill="currentColor" class="size-6">
                  <rect x="6" y="4.5" width="4.2" height="15" rx="1.4" />
                  <rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  class="ml-0.5 size-6"
                >
                  <path d="M7 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 7 5.2Z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              aria-label="Piste suivante"
              onClick$={() => changerPiste(1)}
              class="cursor-pointer rounded-full p-2 text-white/85 transition hover:bg-white/10 hover:text-white active:scale-90"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" class="size-6">
                <path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" />
              </svg>
            </button>
          </div>

          {/* Barre de volume horizontale fluide au glisser façon écran verrouillé iPhone */}
          <div class="mt-2.5 flex items-center gap-2.5 text-white/55">
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              class="size-3.5 shrink-0"
              aria-hidden="true"
            >
              <path d="M11 5 6 9H2v6h4l5 4V5z" />
            </svg>
            <div
              ref={volTrackRef}
              role="slider"
              tabIndex={0}
              aria-label="Régler le volume"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={volume.value}
              onKeyDown$={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                  reglerVolume(volume.value + 5, true);
                } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                  reglerVolume(volume.value - 5, true);
                }
              }}
              class="flex flex-1 cursor-ew-resize touch-none items-center py-2 select-none"
            >
              <span class="relative block h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <span
                  ref={volFillRef}
                  style={{
                    transform: `scaleX(${(volume.value / 100).toFixed(4)})`,
                  }}
                  class="block h-full w-full origin-left rounded-full bg-white/90 will-change-transform"
                />
              </span>
            </div>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="size-3.5 shrink-0"
              aria-hidden="true"
            >
              <polygon
                points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"
                fill="currentColor"
              />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          </div>
        </div>
      </section>
    </div>
  );
});
