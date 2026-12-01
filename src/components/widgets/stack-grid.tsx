import { component$ } from "@builder.io/qwik";
import { hexToRgb } from "~/lib/color";
import type { Tech } from "~/data/stack";

/** `#FF5A1F` + 0.14 → `rgb(255 90 31 / 0.14)` */
const tint = (hex: string, alpha: number) => {
  const { r, g, b } = hexToRgb(hex);
  return `rgb(${r} ${g} ${b} / ${alpha})`;
};

