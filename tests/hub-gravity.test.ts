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

// 1. Initialisation au-dessus des cases
{
  const corps = creerCorps([
    { x: 0, y: 0, w: 300, h: 180 },
    { x: 310, y: 0, w: 220, h: 180 },
    { x: 0, y: 190, w: 530, h: 160 },
  ]);
  t("3 corps créés", corps.length === 3);
  t(
    "tous partent au-dessus de leur case (y < 0)",
    corps.every((c) => c.y < 0),
  );
}

// 2. Collision élastique AABB entre deux widgets qui se cognent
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
    vx: -6,
    vy: 0,
    rot: 0,
    vRot: 0,
    masse: 1,
  };
  const choc = resoudreCollision(a, b, 0.6);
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

// 4. Simulation complète : les widgets chutent, se cognent, puis se posent en (0, 0, 0)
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
  while (actif && steps < 200) {
    elapsed += 16.67;
    actif = stepGravite(corps, 1, elapsed);
    steps++;
  }

  t("la simulation se termine en moins de 2 s", !actif && elapsed <= 1900);
  t(
    "tous les widgets reviennent près de leur case (|x|,|y| < 2 px, |rot| < 1°)",
    corps.every(
      (c) => Math.abs(c.x) < 2 && Math.abs(c.y) < 2 && Math.abs(c.rot) < 1,
    ),
  );
}

console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko === 0 ? 0 : 1);
