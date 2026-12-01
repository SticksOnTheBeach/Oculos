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

