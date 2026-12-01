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

