/*
 * Point d'entrée pour Vercel Edge en production.
 *
 * L'adaptateur `node-server` reste en place pour l'auto-hébergement, mais il
 * produit un serveur Node que Vercel ne sait pas servir : c'est ce qui donnait
 * un 404 « Resource Not Found » après un déploiement pourtant réussi.
 *
 * Documentation : https://qwik.dev/docs/deployments/vercel-edge/
 */
import {
  createQwikCity,
  type PlatformVercel,
} from "@builder.io/qwik-city/middleware/vercel-edge";
import qwikCityPlan from "@qwik-city-plan";
import render from "./entry.ssr";

declare global {
  type QwikCityPlatform = PlatformVercel;
}

export default createQwikCity({ render, qwikCityPlan });
