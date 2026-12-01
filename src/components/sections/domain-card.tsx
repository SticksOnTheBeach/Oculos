import { component$ } from "@builder.io/qwik";
import type { ClassList } from "@builder.io/qwik";
import { colorCodes, isLight } from "~/lib/color";
import type { Domain } from "~/data/projects";

/**
 * Tuile de domaine à double face façon rideau coulissant :
 *  - au repos, la face colorée (`face2`) occupe toute la carte avec le titre,
 *    un reflet demi-largeur et les codes HEX/RGB/HSL ;
 *  - au survol (ou au focus clavier), elle se replie en bandeau de 54 px en
 *    bas pendant que le titre rétrécit, révélant les réalisations du domaine
 *    (`face1`) dessous.
 */
type Props = {
  domain: Domain;
  /** `ClassList` et non `string` : l'appelant passe position + coins */
  class?: ClassList;
};

