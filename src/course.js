import { CatmullRomCurve3, Vector3 } from "three";
export const scale = 15,
  width = 37;
export const paths = [
  [
    [1495, 770],
    [1495, 270],
    [1470, 189],
    [1380, 130],
    [1240, 126],
    [370, 126],
    [245, 131],
    [153, 179],
    [105, 266],
    [105, 480],
    [151, 564],
    [258, 616],
    [392, 613],
    [490, 565],
    [500, 485],
    [447, 345],
    [451, 274],
    [510, 230],
    [600, 225],
    [662, 269],
    [666, 332],
    [605, 382],
    [465, 406],
    [355, 427],
    [284, 473],
    [283, 545],
    [354, 625],
    [475, 676],
    [630, 692],
    [893, 690],
    [949, 699],
    [1025, 742],
  ],
  [
    [914, 691],
    [884, 587],
    [902, 523],
    [949, 433],
    [943, 365],
    [875, 287],
    [754, 246],
  ],
  [
    [754, 246],
    [905, 292],
    [1080, 336],
    [1173, 396],
    [1220, 484],
    [1223, 760],
  ],
].map((row) =>
  new CatmullRomCurve3(
    row.map(([x, z]) => new Vector3(x, 0, z)),
  ).getSpacedPoints(row.length * 16),
);
export const height = (x, z) =>
  Math.max(0, Math.min(1, (188 - z * scale) / 20, (z * scale - 64) / 20)) *
  Math.max(0, Math.min(25, x - 28, 79 - x)) *
  0.1;
const bins = new Map();
for (let line of paths)
  line.slice(1).forEach((b, i) => {
    let a = line[i],
      dx = b.x - a.x,
      dz = b.z - a.z;
    for (let j = Math.floor(a.x / 60) - 2; j <= Math.floor(a.x / 60) + 2; j++)
      for (
        let k = Math.floor(a.z / 60) - 2;
        k <= Math.floor(a.z / 60) + 2;
        k++
      ) {
        let key = j + k * 100;
        if (!bins.has(key)) bins.set(key, []);
        bins.get(key).push([a, dx, dz, dx * dx + dz * dz]);
      }
  });
export function clearance(x, z) {
  let best = Math.min(222 - x, x - 105, z - 297, 417 - z);
  for (let [a, u, v, l] of bins.get(
    Math.floor(x / 60) + 100 * Math.floor(z / 60),
  ) || []) {
    let X = x - a.x,
      Z = z - a.z,
      t = Math.max(0, Math.min(1, (X * u + Z * v) / l));
    best = Math.max(
      best,
      width - Math.sqrt((X - u * t) ** 2 + (Z - v * t) ** 2),
    );
  }
  return best / scale;
}
export function margin(p, contact) {
  let m = Infinity,
    { x, z, c, a } = p;
  for (let i = 0; i <= 6; i++)
    for (let d of [-c.w / 2, 0, c.w / 2]) {
      let f = (i * c.l) / 6 - c.rear;
      const px = x + Math.sin(a) * f + Math.cos(a) * d,
        pz = z - Math.cos(a) * f + Math.sin(a) * d;
      const separation = clearance(px * scale, pz * scale);
      if (separation < m) {
        m = separation;
        if (contact)
          Object.assign(contact, {
            x: px,
            z: pz,
            part: [
              i < 2 ? "rear" : i > 4 ? "front" : "middle",
              d < 0 ? "left" : d > 0 ? "right" : "centre",
            ].join(" "),
          });
      }
    }
  return m;
}
