import { component$, isDev } from "@builder.io/qwik";
import { QwikCityProvider, RouterOutlet } from "@builder.io/qwik-city";
import { RouterHead } from "./components/router-head/router-head";

import "./global.css";

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("theme");var d=s==="dark"||(s!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");}catch(e){}})();`;

export default component$(() => {
  /**
   * The root of a QwikCity site always start with the <QwikCityProvider> component,
   * immediately followed by the document's <head> and <body>.
   *
   * Don't remove the `<head>` and `<body>` elements.
   */

  return (
    <QwikCityProvider>
      <head>
        <meta charset="utf-8" />
        <script dangerouslySetInnerHTML={THEME_INIT_SCRIPT} />
        {!isDev && (
          <link
            rel="manifest"
            href={`${import.meta.env.BASE_URL}manifest.json`}
          />
        )}
        <RouterHead />
      </head>
      {/* Pas de couleur de fond sur <body> : elle serait peinte PAR-DESSUS les
          couches Aurora (-z-20) et ASCII (-z-10), qui sont des enfants à
          z-index négatif et passent donc plus tôt dans l'ordre de peinture.
          Le fond de page est posé sur <html> dans global.css. */}
      <body class="text-ink antialiased transition-colors duration-300 motion-reduce:transition-none">
        <RouterOutlet />
      </body>
    </QwikCityProvider>
  );
});
