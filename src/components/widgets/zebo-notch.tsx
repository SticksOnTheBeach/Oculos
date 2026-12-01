import {
  $,
  component$,
  useSignal,
  useStore,
  useVisibleTask$,
  type QRL,
} from "@builder.io/qwik";
import { profile } from "~/data/profile";

type Onglet = "zebo" | "apps" | "ia" | "drop";
type Cote = "right" | "left";

type FichierDepose = {
  nom: string;
  taille: string;
};

const PHRASES_ZEBO = [
  "SOON… In progress…",
  "Je suis ton curseur des yeux 👀",
  "Glisse la poignée ⋮⋮ pour me balader !",
  "Essaie le mode sieste 💤",
  "Dépose un fichier dans l'onglet Drop !",
];

const QUESTIONS_IA = [
  { label: "Stack", q: "Quelle est la stack de Mael ?" },
  { label: "Stage 2027", q: "Mael cherche un stage ?" },
  { label: "Drones FPV", q: "Parle-moi des drones FPV" },
  { label: "Contact", q: "Comment contacter Mael ?" },
];

function formaterTaille(octets: number): string {
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${(octets / 1024).toFixed(1)} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1)} Mo`;
}

function repondreIA(question: string): string {
  const q = question.toLowerCase();
  if (q.includes("stack") || q.includes("rust") || q.includes("langage")) {
    return "Mael code en Rust (Axum, sqlx), TypeScript, Java/Spring Boot, C# et embarqué ESP32.";
  }
  if (q.includes("stage") || q.includes("2027") || q.includes("but")) {
    return "Il est en 2e année de BUT Informatique à Limoges et cherche un stage 2027 en réseaux, cybersécurité ou systèmes.";
  }
  if (q.includes("drone") || q.includes("fpv") || q.includes("embarq")) {
    return "Il monte ses propres drones FPV de A à Z et y développe ses algorithmes embarqués.";
  }
  if (q.includes("contact") || q.includes("mail") || q.includes("github")) {
    return `Tu peux le joindre via la section #contact ou sur GitHub (@${profile.handle}).`;
  }
  if (q.includes("latice") || q.includes("jeu")) {
    return "Latice est jouable directement sur le site depuis l'onglet Apps ou la section Projets !";
  }
  return "Je suis Zebo, l'assistant embarqué de la side notch ! Demande-moi la stack, le stage 2027, les drones FPV ou Latice.";
}

/** Mascotte nuage rose Zebo (éveillée avec suivi des yeux, ou en mode sieste). */
const ZeboMascot = component$<{
  eyeX: number;
  eyeY: number;
  sleeping: boolean;
  petted: boolean;
  size?: "sm" | "lg";
}>(({ eyeX, eyeY, sleeping, petted, size = "lg" }) => {
  const cls = size === "sm" ? "size-11" : "size-16";

  if (sleeping) {
    return (
      <svg viewBox="0 0 96 76" class={cls} aria-hidden="true">
        {/* zZz flottants */}
        <text
          x="44"
          y="16"
          fill="#c4b5fd"
          font-size="9"
          font-weight="800"
          class="zebo-zzz"
        >
          z
        </text>
        <text
          x="52"
          y="11"
          fill="#a78bfa"
          font-size="11"
          font-weight="800"
          class="zebo-zzz-delay"
        >
          Z
        </text>
        {/* Cadre de lit en bois */}
        <rect x="8" y="34" width="6" height="34" rx="2" fill="#9a6345" />
        <rect x="80" y="46" width="6" height="22" rx="2" fill="#9a6345" />
        <rect x="8" y="57" width="78" height="7" rx="2" fill="#9a6345" />
        {/* Oreiller */}
        <rect x="14" y="45" width="22" height="12" rx="5" fill="#f3f4f6" />
        {/* Bonnet de nuit bleu */}
        <path
          d="M12 37 C10 22, 22 18, 30 22 C24 26, 20 33, 18 42 Z"
          fill="#4b6ef5"
        />
        <circle cx="29" cy="21" r="3" fill="#ffffff" />
        {/* Nuage rose qui dort */}
        <path
          d="M19 42 C16 33, 23 24, 32 25 C38 22, 46 27, 45 36 C47 45, 39 50, 29 50 C22 50, 18 47, 19 42 Z"
          fill="#ffd9ea"
        />
        {/* Yeux fermés et bouche qui dort */}
        <path
          d="M27 36 Q29.5 39 32 36"
          fill="none"
          stroke="#352333"
          stroke-width="1.8"
          stroke-linecap="round"
        />
        <path
          d="M36 36 Q38.5 39 41 36"
          fill="none"
          stroke="#352333"
          stroke-width="1.8"
          stroke-linecap="round"
        />
        <circle
          cx="34"
          cy="42"
          r="1.8"
          fill="none"
          stroke="#352333"
          stroke-width="1.5"
        />
        {/* Couette lavande */}
        <path
          d="M36 57 L36 38 C36 29, 49 27, 56 36 L77 38 C81 38, 82 41, 82 45 L82 57 Z"
          fill="#9c7df7"
        />
        <path
          d="M41 53 L41 40 C41 36, 44 34, 46 34"
          fill="none"
          stroke="#c9b8ff"
          stroke-width="2.5"
          stroke-linecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 100 84"
      class={[
        cls,
        "transition-transform duration-300 motion-reduce:transition-none",
        petted ? "scale-110 -rotate-3" : "",
      ]}
      aria-hidden="true"
    >
      {/* Nuage rose fidèle à side-notch.webp */}
      <path
        d="M25 69 C11 69, 7 58, 12 49 C7 41, 13 29, 25 29 C28 13, 47 7, 61 15 C68 19, 71 25, 72 30 C85 31, 92 43, 86 55 C84 65, 76 70, 62 70 Z"
        fill="#ffd9ea"
      />
      {/* Doux reflet sur le sommet du nuage */}
      <path
        d="M35 20 C42 15, 53 15, 60 20"
        fill="none"
        stroke="#fff3f8"
        stroke-width="3"
        stroke-linecap="round"
        opacity="0.7"
      />
      {/* Joues roses quand on le caresse */}
      {petted && (
        <>
          <ellipse
            cx="33"
            cy="54"
            rx="5"
            ry="2.8"
            fill="#ff8ec4"
            opacity="0.7"
          />
          <ellipse
            cx="67"
            cy="54"
            rx="5"
            ry="2.8"
            fill="#ff8ec4"
            opacity="0.7"
          />
        </>
      )}
      {/* Visage qui suit le curseur */}
      <g
        style={{
          transform: `translate(${eyeX.toFixed(1)}px, ${eyeY.toFixed(1)}px)`,
        }}
        class="transition-transform duration-75 ease-out motion-reduce:transition-none"
      >
        <g class="zebo-eyes">
          <rect
            x="38"
            y="38"
            width="6.5"
            height="12.5"
            rx="3.2"
            fill="#352333"
          />
          <rect
            x="57"
            y="39"
            width="6.5"
            height="12.5"
            rx="3.2"
            fill="#352333"
          />
        </g>
        <path
          d={petted ? "M44 54 Q50.5 62 57 54" : "M45 55 Q50.5 61 56 55"}
          fill="none"
          stroke="#352333"
          stroke-width="3"
          stroke-linecap="round"
        />
      </g>
    </svg>
  );
});

/**
 * Zebo — Side Notch interactive qui se lance directement dans la page
 * lorsqu'on clique sur le projet Zebo, et navigue le long du côté de l'écran.
 */
export const ZeboNotch = component$<{ onClose$: QRL<() => void> }>(
  ({ onClose$ }) => {
    const expanded = useSignal(true);
    const pinned = useSignal(false);
    const side = useSignal<Cote>("right");
    const tab = useSignal<Onglet>("zebo");
    const sleeping = useSignal(false);
    const petted = useSignal(false);
    const phraseIdx = useSignal(0);

    /** Position verticale le long du côté (en % de la hauteur d'écran) */
    const topPct = useSignal(44);
    const dragging = useSignal(false);
    const heure = useSignal("--:--");

    /** Regard de la mascotte vers le curseur */
    const eyeX = useSignal(0);
    const eyeY = useSignal(0);

    /** Onglet IA */
    const question = useSignal("");
    const reponse = useSignal(
      "Salut ! Je suis Zebo. Pose-moi une question sur Mael ou clique un raccourci ci-dessous.",
    );

    /** Onglet Drop */
    const dragOverDrop = useSignal(false);
    const fichiers = useStore<{ items: FichierDepose[] }>({ items: [] });

    const containerRef = useSignal<HTMLElement>();
    const closeTimer = useSignal<number | undefined>(undefined);
    const petTimer = useSignal<number | undefined>(undefined);

    // eslint-disable-next-line qwik/no-use-visible-task -- horloge, suivi du regard et navigation verticale au scroll/drag
    useVisibleTask$(({ cleanup }) => {
      const fmt = new Intl.DateTimeFormat("fr-FR", {
        timeZone: profile.timeZone,
        hour: "2-digit",
        minute: "2-digit",
      });
      const tic = () => (heure.value = fmt.format(new Date()));
      tic();
      const clockId = window.setInterval(tic, 15_000);

      const onPointerMove = (e: PointerEvent) => {
        // Déplacement vertical libre le long du bord
        if (dragging.value) {
          const pct = (e.clientY / window.innerHeight) * 100;
          topPct.value = Math.min(82, Math.max(16, pct));
        }

        // Suivi du curseur par les yeux de Zebo
        const el = containerRef.value;
        if (!el || sleeping.value) return;
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const angle = Math.atan2(e.clientY - cy, e.clientX - cx);
        const dist = Math.min(
          1,
          Math.hypot(e.clientX - cx, e.clientY - cy) / 260,
        );
        eyeX.value = Math.cos(angle) * 4.5 * dist;
        eyeY.value = Math.sin(angle) * 3.5 * dist;
      };

      const onPointerUp = () => {
        dragging.value = false;
      };

      // Zebo glisse doucement le long du bord quand on parcourt la page
      const onScroll = () => {
        if (dragging.value || expanded.value) return;
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        topPct.value = 22 + ratio * 56;
      };

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("scroll", onScroll, { passive: true });

      cleanup(() => {
        window.clearInterval(clockId);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("scroll", onScroll);
      });
    });

    const ouvrir = $(() => {
      if (closeTimer.value !== undefined) {
        window.clearTimeout(closeTimer.value);
        closeTimer.value = undefined;
      }
      expanded.value = true;
    });

    const fermerSiNonEpingle = $(() => {
      if (pinned.value || dragging.value) return;
      if (closeTimer.value !== undefined) {
        window.clearTimeout(closeTimer.value);
      }
      closeTimer.value = window.setTimeout(() => {
        expanded.value = false;
        closeTimer.value = undefined;
      }, 240);
    });

    const caresserZebo = $(() => {
      if (sleeping.value) {
        sleeping.value = false;
        return;
      }
      petted.value = true;
      phraseIdx.value = (phraseIdx.value + 1) % PHRASES_ZEBO.length;
      if (petTimer.value !== undefined) {
        window.clearTimeout(petTimer.value);
      }
      petTimer.value = window.setTimeout(() => {
        petted.value = false;
        petTimer.value = undefined;
      }, 900);
    });

    const ajouterFichiers = $((liste: FileList | null) => {
      if (!liste || liste.length === 0) return;
      for (let i = 0; i < liste.length; i++) {
        const f = liste[i];
        fichiers.items.unshift({
          nom: f.name,
          taille: formaterTaille(f.size),
        });
      }
      if (fichiers.items.length > 6) {
        fichiers.items.splice(6);
      }
    });

    const poserQuestionIA = $((texte: string) => {
      const propre = texte.trim();
      if (!propre) return;
      reponse.value = repondreIA(propre);
      question.value = "";
    });

    const aDroite = side.value === "right";

    return (
      <aside
        ref={containerRef}
        aria-label="Zebo — Side Notch interactive"
        onMouseEnter$={ouvrir}
        onMouseLeave$={fermerSiNonEpingle}
        style={{
          top: `${topPct.value}%`,
        }}
        class={[
          "fixed z-50 -translate-y-1/2 select-none",
          dragging.value
            ? ""
            : "transition-[top,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          aDroite ? "right-0" : "left-0",
        ]}
      >
        {/* Corps noir macOS Side Notch collé au bord de l'écran */}
        <div
          class={[
            "zebo-enter relative flex flex-col overflow-hidden border border-white/14 bg-[#060608] text-white shadow-[0_24px_70px_-10px_rgba(0,0,0,0.82)] transition-[width,padding,border-radius] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            aDroite
              ? "rounded-l-[26px] border-r-0"
              : "rounded-r-[26px] border-l-0",
            expanded.value
              ? "w-[310px] max-w-[92vw] p-3.5"
              : "w-[68px] px-2 py-3",
          ]}
        >
          {/* ── Mode compact collé sur le côté ───────────────────────── */}
          {!expanded.value ? (
            <div class="flex flex-col items-center gap-2">
              {/* Poignée discrète pour faire glisser Zebo le long du bord */}
              <button
                type="button"
                aria-label="Déplacer Zebo verticalement"
                title="Glisser pour déplacer sur le côté"
                onPointerDown$={() => (dragging.value = true)}
                class="cursor-grab py-0.5 text-[10px] leading-none tracking-widest text-white/35 transition hover:text-white/75 active:cursor-grabbing"
              >
                •••
              </button>

              <button
                type="button"
                aria-label="Ouvrir Zebo"
                onClick$={ouvrir}
                class="flex cursor-pointer flex-col items-center gap-1.5"
              >
                <ZeboMascot
                  eyeX={eyeX.value}
                  eyeY={eyeY.value}
                  sleeping={sleeping.value}
                  petted={petted.value}
                  size="sm"
                />
                <span class="font-mono text-[10px] font-bold tracking-wider text-white/80 tabular-nums">
                  {heure.value}
                </span>
              </button>
            </div>
          ) : (
            /* ── Mode déployé : l'île interactive complète ────────────── */
            <div class="flex flex-col gap-3">
              {/* Barre de titre + contrôles latéraux */}
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Glisser Zebo sur le côté"
                    title="Glisser vers le haut ou le bas"
                    onPointerDown$={() => (dragging.value = true)}
                    class="cursor-grab rounded-md px-1 py-0.5 font-mono text-xs text-white/40 transition hover:bg-white/10 hover:text-white active:cursor-grabbing"
                  >
                    ⋮⋮
                  </button>
                  <span class="text-xs font-bold tracking-wide text-white">
                    Zebo
                  </span>
                  <span class="font-mono text-[10px] text-white/45 tabular-nums">
                    {heure.value}
                  </span>
                </div>

                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    title={
                      aDroite
                        ? "Basculer sur le bord gauche"
                        : "Basculer sur le bord droit"
                    }
                    aria-label="Changer de côté"
                    onClick$={() => (side.value = aDroite ? "left" : "right")}
                    class="flex size-6 cursor-pointer items-center justify-center rounded-full bg-white/8 text-[11px] text-white/75 transition hover:bg-white/18 hover:text-white"
                  >
                    ⇄
                  </button>
                  <button
                    type="button"
                    title={sleeping.value ? "Réveiller Zebo" : "Mode sieste"}
                    aria-label="Basculer le mode sieste"
                    onClick$={() => {
                      sleeping.value = !sleeping.value;
                      tab.value = "zebo";
                    }}
                    class={[
                      "flex size-6 cursor-pointer items-center justify-center rounded-full text-[11px] transition",
                      sleeping.value
                        ? "bg-[#6a35f2]/60 text-white"
                        : "bg-white/8 text-white/75 hover:bg-white/18 hover:text-white",
                    ]}
                  >
                    💤
                  </button>
                  <button
                    type="button"
                    title={pinned.value ? "Désépingler" : "Garder ouvert"}
                    aria-label="Épingler Zebo"
                    aria-pressed={pinned.value}
                    onClick$={() => (pinned.value = !pinned.value)}
                    class={[
                      "flex size-6 cursor-pointer items-center justify-center rounded-full text-[11px] transition",
                      pinned.value
                        ? "bg-white text-[#060608]"
                        : "bg-white/8 text-white/75 hover:bg-white/18 hover:text-white",
                    ]}
                  >
                    📌
                  </button>
                  <button
                    type="button"
                    title="Fermer Zebo"
                    aria-label="Fermer Zebo"
                    onClick$={onClose$}
                    class="flex size-6 cursor-pointer items-center justify-center rounded-full bg-white/8 text-[11px] text-white/75 transition hover:bg-red-500/80 hover:text-white"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Onglets : Zebo · Apps · IA · Drop */}
              <div class="grid grid-cols-4 gap-1 rounded-xl bg-white/[0.06] p-1 font-mono text-[10px] font-semibold uppercase">
                {(
                  [
                    { id: "zebo", label: "Zebo" },
                    { id: "apps", label: "Apps" },
                    { id: "ia", label: "IA" },
                    { id: "drop", label: "Drop" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick$={() => (tab.value = t.id)}
                    class={[
                      "cursor-pointer rounded-lg py-1.5 transition",
                      tab.value === t.id
                        ? "bg-white text-[#060608] shadow"
                        : "text-white/65 hover:text-white",
                    ]}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* ── Onglet 1 : Mascotte Zebo ── */}
              {tab.value === "zebo" && (
                <div class="flex items-center gap-3 rounded-2xl bg-white/[0.04] px-3 py-3">
                  <button
                    type="button"
                    onClick$={caresserZebo}
                    aria-label="Interagir avec Zebo"
                    class="shrink-0 cursor-pointer transition hover:scale-105"
                  >
                    <ZeboMascot
                      eyeX={eyeX.value}
                      eyeY={eyeY.value}
                      sleeping={sleeping.value}
                      petted={petted.value}
                      size="lg"
                    />
                  </button>
                  <div class="min-w-0 flex-1">
                    <p class="text-sm font-bold text-white">
                      {sleeping.value
                        ? "Chut… Zebo dort"
                        : `Salut, ${profile.name} !`}
                    </p>
                    <p class="mt-0.5 text-xs leading-snug text-white/70">
                      {sleeping.value
                        ? "Clique sur le lit ou 💤 pour le réveiller."
                        : PHRASES_ZEBO[phraseIdx.value]}
                    </p>
                  </div>
                </div>
              )}

              {/* ── Onglet 2 : Raccourcis d'apps / sections ── */}
              {tab.value === "apps" && (
                <div class="grid grid-cols-3 gap-1.5">
                  {[
                    { label: "Profil", href: "#profil", icon: "◈" },
                    { label: "Domaines", href: "#domaines", icon: "❖" },
                    { label: "Projets", href: "#projets", icon: "▣" },
                    { label: "Parcours", href: "#parcours", icon: "◎" },
                    { label: "Latice", href: "/jeux/latice/", icon: "▶" },
                  ].map((app) => (
                    <a
                      key={app.label}
                      href={app.href}
                      class="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/[0.06] py-2.5 text-center text-[11px] font-medium text-white/85 transition hover:border-white/25 hover:bg-white/15 hover:text-white"
                    >
                      <span class="text-base leading-none text-[#ffd9ea]">
                        {app.icon}
                      </span>
                      <span>{app.label}</span>
                    </a>
                  ))}
                  <button
                    type="button"
                    onClick$={() => {
                      const next =
                        !document.documentElement.classList.contains("dark");
                      document.documentElement.classList.toggle("dark", next);
                      try {
                        localStorage.setItem("theme", next ? "dark" : "light");
                      } catch {
                        /* ignore */
                      }
                      window.dispatchEvent(new Event("theme-change"));
                    }}
                    class="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/[0.06] py-2.5 text-center text-[11px] font-medium text-white/85 transition hover:border-white/25 hover:bg-white/15 hover:text-white"
                  >
                    <span class="text-base leading-none text-[#ffd9ea]">◐</span>
                    <span>Thème</span>
                  </button>
                </div>
              )}

              {/* ── Onglet 3 : Mini IA Zebo ── */}
              {tab.value === "ia" && (
                <div class="flex flex-col gap-2">
                  <p class="rounded-xl bg-white/[0.06] p-2.5 text-xs leading-relaxed text-white/85">
                    {reponse.value}
                  </p>
                  <div class="flex flex-wrap gap-1">
                    {QUESTIONS_IA.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick$={() => poserQuestionIA(item.q)}
                        class="cursor-pointer rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-white/75 transition hover:bg-white/15 hover:text-white"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <form
                    preventdefault:submit
                    onSubmit$={() => poserQuestionIA(question.value)}
                    class="flex gap-1.5"
                  >
                    <input
                      type="text"
                      value={question.value}
                      placeholder="Demande à Zebo…"
                      aria-label="Question pour Zebo"
                      onInput$={(_, el) => (question.value = el.value)}
                      class="min-w-0 flex-1 rounded-lg border border-white/15 bg-white/[0.07] px-2.5 py-1.5 text-xs text-white placeholder:text-white/40 focus:border-[#ffd9ea] focus:outline-none"
                    />
                    <button
                      type="submit"
                      class="cursor-pointer rounded-lg bg-[#ffd9ea] px-2.5 py-1.5 font-mono text-[10px] font-bold text-[#060608] transition hover:brightness-105"
                    >
                      ↵
                    </button>
                  </form>
                </div>
              )}

              {/* ── Onglet 4 : Zone de dépôt de fichiers (Drop) ── */}
              {tab.value === "drop" && (
                <div class="flex flex-col gap-2">
                  <label
                    preventdefault:dragover
                    preventdefault:drop
                    onDragOver$={() => (dragOverDrop.value = true)}
                    onDragLeave$={() => (dragOverDrop.value = false)}
                    onDrop$={(e) => {
                      dragOverDrop.value = false;
                      void ajouterFichiers(e.dataTransfer?.files ?? null);
                    }}
                    class={[
                      "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-3 py-4 text-center text-xs transition",
                      dragOverDrop.value
                        ? "border-[#ffd9ea] bg-[#ffd9ea]/15 text-white"
                        : "border-white/25 bg-white/[0.04] text-white/65 hover:border-white/45 hover:text-white",
                    ]}
                  >
                    <input
                      type="file"
                      multiple
                      class="sr-only"
                      onChange$={(_, el) => {
                        void ajouterFichiers(el.files);
                        el.value = "";
                      }}
                    />
                    <span class="font-semibold text-white/90">
                      Dépose un fichier ici
                    </span>
                    <span class="font-mono text-[10px] text-white/50">
                      ou clique pour choisir
                    </span>
                  </label>

                  {fichiers.items.length > 0 && (
                    <div class="space-y-1">
                      <ul class="max-h-24 space-y-1 overflow-y-auto">
                        {fichiers.items.map((f, idx) => (
                          <li
                            key={`${f.nom}-${idx}`}
                            class="flex items-center justify-between gap-2 rounded-lg bg-white/[0.06] px-2.5 py-1 font-mono text-[10px]"
                          >
                            <span class="truncate text-white/85">{f.nom}</span>
                            <span class="shrink-0 text-white/45">
                              {f.taille}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick$={() => (fichiers.items = [])}
                        class="w-full cursor-pointer rounded-lg py-1 font-mono text-[10px] text-white/50 transition hover:bg-white/10 hover:text-white"
                      >
                        Vider la tablette
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    );
  },
);
