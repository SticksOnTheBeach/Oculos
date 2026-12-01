export type Tech = {
  name: string;
  /** Chemin vers le vrai logo officiel dans /public/stack */
  icon: string;
  /** Teinte de la tuile en verre */
  hex: string;
  /** true pour les logos purement noirs (inversés en blanc en mode sombre) */
  invertDark?: boolean;
};

/** Ajoute / retire des technos ici. Tous les logos vivent dans /public/stack. */
export const stack: Tech[] = [
  { name: "Rust", icon: "/stack/rust.svg", hex: "#e4572e", invertDark: true },
  { name: "Java", icon: "/stack/java.svg", hex: "#ea2d2e" },
  { name: "TypeScript", icon: "/stack/typescript.svg", hex: "#3178c6" },
  { name: "JavaScript", icon: "/stack/javascript.svg", hex: "#f7df1e" },
  { name: "C# / .NET", icon: "/stack/csharp.svg", hex: "#9b4f96" },
  { name: "PHP", icon: "/stack/php.svg", hex: "#777bb3" },
  { name: "Qwik", icon: "/stack/qwik.svg", hex: "#18b6f6" },
  { name: "React", icon: "/stack/react.svg", hex: "#61dafb" },
  { name: "Tailwind", icon: "/stack/tailwindcss.svg", hex: "#38bdf8" },
  { name: "Node.js", icon: "/stack/nodejs.svg", hex: "#5fa04e" },
  {
    name: "Express",
    icon: "/stack/express.svg",
    hex: "#64748b",
    invertDark: true,
  },
  { name: "PostgreSQL", icon: "/stack/postgresql.svg", hex: "#336791" },
  { name: "MySQL", icon: "/stack/mysql.svg", hex: "#00618a" },
  { name: "Docker", icon: "/stack/docker.svg", hex: "#2496ed" },
  { name: "Linux", icon: "/stack/linux.svg", hex: "#f59e0b" },
  { name: "Git", icon: "/stack/git.svg", hex: "#f05032" },
  { name: "ESP32", icon: "/stack/esp32.svg", hex: "#e7352c" },
  { name: "Android", icon: "/stack/androidstudio.svg", hex: "#3ddc84" },
  { name: "Kathará", icon: "/stack/kathara.png", hex: "#3b82f6" },
  { name: "JavaFX", icon: "/stack/javafx.png", hex: "#0e7490" },
  { name: "Axum", icon: "/stack/axum.svg", hex: "#6a35f2", invertDark: true },
];
