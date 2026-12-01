import {
  creerCorps,
  resoudreCollision,
  stepGravite,
  type Corps,
} from "../src/lib/hub-gravity";

let ok = 0,
  ko = 0;
const t = (nom: string, cond: boolean) => {
  if (cond) {
    ok++;
  } else {
    ko++;
    console.log("  ÉCHEC :", nom);
  }
};

// 1. Initialisation lancée depuis la droite vers la gauche
{
  const corps = creerCorps([
    { x: 0, y: 0, w: 300, h: 180 },
    { x: 310, y: 0, w: 220, h: 180 },
    { x: 540, y: 0, w: 200, h: 180 },
  ]);
  t("3 corps créés", corps.length === 3);
  t(
    "tous partent décalés à droite (x > 0) et lancés vers la gauche (vx < 0)",
    corps.every((c) => c.x > 0 && c.vx < -15),
  );
  t(
    "les colonnes de droite partent plus loin pour rattraper et cogner celles de gauche",
    corps[2].x > corps[0].x,
  );
}

// 2. Collision élastique AABB entre deux widgets qui se cognent horizontalement
{
  const a: Corps = {
    homeX: 0,
    homeY: 0,
    w: 100,
    h: 100,
    x: 0,
    y: 0,
    vx: 6,
    vy: 0,
    rot: 0,
    vRot: 0,
    masse: 1,
  };
  const b: Corps = {
    homeX: 90,
    homeY: 0,
    w: 100,
    h: 100,
    x: 0,
    y: 0,
    vx: -18,
    vy: 0,
    rot: 0,
    vRot: 0,
    masse: 1,
  };
  const choc = resoudreCollision(a, b, 0.65);
  t("chevauchement détecté", choc === true);
  t("rebond horizontal opposé", a.vx < 0 && b.vx > 0);
  t("couple de rotation généré par le choc", a.vRot !== 0 && b.vRot !== 0);
}

// 3. Pas de collision quand deux widgets sont éloignés
{
  const a: Corps = {
    homeX: 0,
    homeY: 0,
    w: 100,
    h: 100,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    vRot: 0,
    masse: 1,
  };
  const b: Corps = {
    homeX: 300,
    homeY: 0,
    w: 100,
    h: 100,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    vRot: 0,
    masse: 1,
  };
  t("pas de collision à distance", resoudreCollision(a, b) === false);
}

// 4. Simulation complète : arrivée rapide de droite, butée à gauche, carambolage, puis mise en place
{
  const corps = creerCorps([
    { x: 0, y: 0, w: 320, h: 200 },
    { x: 330, y: 0, w: 280, h: 200 },
    { x: 620, y: 0, w: 180, h: 200 },
    { x: 0, y: 210, w: 240, h: 150 },
    { x: 250, y: 210, w: 550, h: 150 },
  ]);

  let elapsed = 0;
  let actif = true;
  let steps = 0;
  let buteeAtteinte = false;
  let rebondDroite = false;

  while (actif && steps < 200) {
    elapsed += 16.67;
    actif = stepGravite(corps, 1, elapsed);
    steps++;
    if (corps[0].homeX + corps[0].x <= -17) buteeAtteinte = true;
    if (buteeAtteinte && corps[0].vx > 2) rebondDroite = true;
  }

  t("le widget de tête percute la butée gauche", buteeAtteinte);
  t("le widget de tête rebondit vers la droite après la butée", rebondDroite);
  t("la simulation se termine en moins de 2,2 s", !actif && elapsed <= 2100);
  t(
    "tous les widgets reviennent près de leur case (|x|,|y| < 2 px, |rot| < 1°)",
    corps.every(
      (c) => Math.abs(c.x) < 2 && Math.abs(c.y) < 2 && Math.abs(c.rot) < 1,
    ),
  );
}

console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko === 0 ? 0 : 1);
