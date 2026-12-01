import { $, component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

type ImageProps = {
  kind: "image";
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Petite étiquette discrète en coin (style mono du site) */
  tag?: string;
};

type VideoProps = {
  kind: "video";
  src: string;
  label: string;
  /** Petite étiquette discrète en coin (style mono du site) */
  tag?: string;
};

type Props = ImageProps | VideoProps;

/**
 * Widget visuel plein cadre (image avec parallaxe au pointeur ou boucle vidéo
 * qui se met en pause hors écran et au clic). Conçu pour vivre dans une
 * `BentoCard` en `!p-0` afin que l'anneau intérieur `.frame` encadre le média.
 */
export const MediaTile = component$<Props>((props) => {
  if (props.kind === "video") {
    return <VideoTile {...props} />;
  }
  return <ImageTile {...props} />;
});

const ImageTile = component$<ImageProps>(({ src, alt, width, height, tag }) => {
  const hovered = useSignal(false);
  const px = useSignal(0);
  const py = useSignal(0);
  const gx = useSignal(50);
  const gy = useSignal(50);

  const onMove = $((e: PointerEvent, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    gx.value = Math.round(nx * 100);
    gy.value = Math.round(ny * 100);
    // Décalage subtil (±7px) pour donner de la profondeur aux stries du verre
    px.value = (0.5 - nx) * 14;
    py.value = (0.5 - ny) * 14;
    hovered.value = true;
  });

  const onLeave = $(() => {
    hovered.value = false;
    px.value = 0;
    py.value = 0;
  });

  return (
    <div
      onPointerMove$={onMove}
      onPointerLeave$={onLeave}
      class="group/media relative min-h-0 flex-1 overflow-hidden select-none"
    >
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        style={{
          transform: hovered.value
            ? `translate3d(${px.value.toFixed(1)}px, ${py.value.toFixed(1)}px, 0) scale(1.08)`
            : "translate3d(0, 0, 0) scale(1.01)",
        }}
        class="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out motion-reduce:!transform-none motion-reduce:transition-none"
      />

      {/* Reflet spéculaire qui glisse avec le curseur */}
      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(240px circle at ${gx.value}% ${gy.value}%, rgb(255 255 255 / 0.24), transparent 70%)`,
        }}
        class={[
          "pointer-events-none absolute inset-0 transition-opacity duration-500 motion-reduce:hidden",
          hovered.value ? "opacity-100" : "opacity-0",
        ]}
      />

      {/* Voile discret en bord de carte + grain subtil */}
      <div
        aria-hidden="true"
        class="grain pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
      />

      {tag && (
        <span class="glass-dark pointer-events-none absolute bottom-3 left-3 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.16em] text-white/85 uppercase">
          {tag}
        </span>
      )}
    </div>
  );
});

