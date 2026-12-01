import { component$ } from "@builder.io/qwik";

/**
 * Les taches de couleur du fond.
 *
 * Deux règles tirées des mesures de pixels :
 *  - elles doivent se CHEVAUCHER. Six taches dans les coins laissaient une
 *    bande centrale mesurée à 95 % de luminosité, pile là où se posent les
 *    cartes : le verre dépoli n'avait plus rien à flouter.
 *  - pas de voile blanc par-dessus. Il rendait tout laiteux pour un gain de
 *    lisibilité nul : le texte est en encre quasi noire, le contraste reste
 *    largement suffisant sur ces pastels.
 */
const BLOBS = [
  {
    class: "-top-40 -left-32 size-[54rem]",
    color: "#ff5a1f",
    opacity: 0.48,
    delay: "0s",
  },
  {
    class: "top-[-6rem] left-[24%] size-[42rem]",
    color: "#ffc247",
    opacity: 0.42,
    delay: "-4s",
  },
  {
    class: "-top-28 right-[-8rem] size-[50rem]",
    color: "#6a35f2",
    opacity: 0.42,
    delay: "-8s",
  },
  {
    class: "top-[34%] left-[-10rem] size-[48rem]",
    color: "#2b7fff",
    opacity: 0.41,
    delay: "-12s",
  },
  {
    class: "top-[28%] left-[34%] size-[46rem]",
    color: "#e23dc4",
    opacity: 0.33,
    delay: "-16s",
  },
  {
    class: "top-[26%] right-[2%] size-[44rem]",
    color: "#11c7a8",
    opacity: 0.37,
    delay: "-20s",
  },
  {
    class: "bottom-[-14rem] left-[14%] size-[50rem]",
    color: "#11c7a8",
    opacity: 0.42,
    delay: "-6s",
  },
  {
    class: "bottom-[-10rem] right-[-6rem] size-[48rem]",
    color: "#e23dc4",
    opacity: 0.43,
    delay: "-18s",
  },
];

