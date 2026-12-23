import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { height, paths, width, scale, clearance } from "./course.js";
import { wheel } from "./physics.js";
const renderer = new T.WebGLRenderer({
  antialias: true,
  canvas: document.querySelector("canvas"),
});
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 1, 0.035, 300);
export function resize(q = 1) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, q));
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
scene.background = new T.Color(0xb3dcfa);
scene.fog = new T.FogExp2(0xd6e6f1, 0.009);
scene.add(new T.HemisphereLight(0xfffaff, 0xc3baa9, 1.65));
let sun = new T.DirectionalLight(0xffefd1, 2.1);
sun.position.set(-45, 60, -30);
scene.add(sun);
function mesh(parent, geo, color, x, y, z) {
  let m = new T.Mesh(
    geo,
    color.isMaterial ? color : new T.MeshStandardMaterial({ color }),
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function box(g, x, y, z, w, h, l, col, r = 0) {
  return mesh(
    g,
    r ? new RoundedBoxGeometry(w, h, l, 2, r) : new T.BoxGeometry(w, h, l),
    col,
    x,
    y,
    z,
  );
}
function group(parent, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function texture(w, h, draw) {
  let el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d"));
  let t = new T.CanvasTexture(el);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
let seed = 11;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
let road = texture(3840, 2160, (c) => {
  c.scale(2, 2);
  c.translate(160, 105);
  c.fillStyle = "#90ae54";
  c.fillRect(-160, -105, 1920, 1080);
  for (let i = -160; i < 1800; i += 60) {
    c.fillStyle = "#ffffff0c";
    c.fillRect(i, -105, 30, 1080);
  }
  c.lineJoin = "round";
  c.lineCap = "butt";
  function stroke(w, color, dash = []) {
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = w;
    c.setLineDash(dash);
    c.beginPath();
    for (let row of paths) {
      c.moveTo(row[0].x, row[0].z);
      for (let p of row) c.lineTo(p.x, p.z);
    }
    c.stroke();
  }
  c.lineCap = "round";
  stroke(2 * width + 13, "#783e31");
  stroke(2 * width + 12, "#df4227");
  c.lineCap = "butt";
  stroke(2 * width + 12, "#faf8e8", [12, 12]);
  c.lineCap = "round";
  stroke(2 * width, "#535860");
  stroke(2 * width - 6, "#fffde8");
  stroke(2 * width - 10, "#555960");
  c.fillRect(105, 297, 117, 120);
  c.strokeStyle = "#ffc735";
  c.lineWidth = 2;
  c.strokeRect(148, 299, 72, 116);
  c.lineCap = "butt";
  stroke(1.6, "#fffde1", [16, 14]);
  for (let [x, z, a] of [
    [1495, 604, 0],
    [1495, 400, 0],
    [1495, 255, 0],
    [1290, 126, -90],
    [699, 126, -90],
    [310, 126, -90],
    [105, 470, 180],
    [377, 618, 80],
    [455, 342, -20],
    [604, 391, -110],
    [622, 691, 90],
    [1223, 580, 180],
  ]) {
    c.save();
    c.translate(x, z);
    c.rotate((a * Math.PI) / 180);
    c.fillStyle = "white";
    c.fill(new Path2D("M0 -18 L11 0 L3 -4 L3 17 H-3 V-4 L-11 0Z"));
    c.restore();
  }
  c.fillStyle = "#ffe056";
  c.fillRect(979, 96, 4, 60);
  c.setLineDash([]);
  c.strokeStyle = "white";
  c.lineWidth = 3;
  for (let x of [480, 530, 580, 630, 680, 870, 920, 970, 1020, 1070]) {
    c.beginPath();
    c.moveTo(x + 10, 100);
    c.lineTo(x, 126);
    c.lineTo(x + 10, 152);
    c.stroke();
  }
  let data = c.getImageData(0, 0, 3840, 2160),
    d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    let v = 28 * (rand() - 0.5);
    for (let j = 0; j < 3; j++) d[i + j] += v;
  }
  c.putImageData(data, 0, 0);
});
let geo = new T.PlaneGeometry(128, 72, 384, 216);
geo.rotateX(-Math.PI / 2);
geo.translate(800 / 15, 0, 435 / 15);
let pos = geo.attributes.position;
for (let i = 0; i < pos.count; i++)
  pos.setY(i, height(pos.getX(i), pos.getZ(i)));
geo.computeVertexNormals();
mesh(scene, geo, new T.MeshStandardMaterial({ map: road }), 0, 0, 0);
box(scene, 50, -0.15, 30, 400, 0.2, 400, 0x879d56);
const dark = 0x172231,
  black = 0x10151b,
  white = 0xe9edf2;
const shadow = new T.MeshBasicMaterial({
  map: texture(128, 128, (c) => {
    let f = c.createRadialGradient(64, 64, 12, 64, 64, 64);
    f.addColorStop(0, "#0b1024ac");
    f.addColorStop(1, "#11182700");
    c.fillStyle = f;
    c.fillRect(0, 0, 128, 128);
  }),
  transparent: true,
  depthWrite: false,
});
function shade(g, x, z, w, l) {
  mesh(g, new T.PlaneGeometry(w, l), shadow, x, 0.035, z).rotation.x =
    -Math.PI / 2;
}
let foliage = new T.DodecahedronGeometry(1, 0);
for (let i = 0; i < 88; i++) {
  let x = i < 44 ? i * 2.85 - 9 : i < 66 ? -4 : 111,
    z = i < 44 ? -5 - rand() * 6 : (i % 22) * 3;
  let h = 3 + rand() * 4;
  box(scene, x, h / 4, z, 0.26, h / 2, 0.26, 0x614730);
  shade(scene, x + 1, z, 7, 5);
  for (let j = 0; j < 4; j++)
    mesh(
      scene,
      foliage,
      [0x467834, 0x659437, 0x356330, 0x84a944][j],
      x + rand() * 2 - 1,
      h * 0.68 + rand() * 1.4,
      z + rand() * 2 - 1,
    ).scale.setScalar(h * 0.32);
}
for (let i = 0; i < 30; i++) {
  let h = 5 + rand() * 18;
  box(scene, i * 6 - 40, h / 2, -25 - rand() * 15, 6, h, 8, 0x93acbf);
}
for (let x of [1, 105]) {
  box(scene, x, 0.36, 29, 0.18, 0.72, 58, 0xe3d9c6);
  for (let i = 0; i < 58; i += 4) {
    box(scene, x, 1, i, 0.09, 2, 0.09, dark);
  }
  box(scene, x, 1.8, 29, 0.07, 0.08, 58, dark);
}
for (let z = 14; z < 52; z += 8) {
  for (let x of [96.65, 102.7]) {
    let g = group(scene, x, 0, z);
    box(g, 0, 0.04, 0, 0.41, 0.08, 0.41, black);
    mesh(g, new T.CylinderGeometry(0.04, 0.17, 0.6, 12), 0xff5c0a, 0, 0.37, 0);
    mesh(g, new T.CylinderGeometry(0.086, 0.114, 0.12, 12), white, 0, 0.43, 0);
    shade(g, 0.09, 0, 0.8, 0.6);
  }
  box(scene, 104, 3, z, 0.09, 6, 0.09, dark);
  box(scene, 103.35, 6, z, 1.4, 0.1, 0.13, dark);
}
function sign(x, z, y, angle, label) {
  let g = group(scene, x, y, z);
  g.rotation.y = angle;
  box(g, 0, 1.2, 0, 0.07, 2.4, 0.07, dark);
  mesh(
    g,
    new T.PlaneGeometry(2.6, 0.8),
    new T.MeshBasicMaterial({
      map: texture(520, 160, (c) => {
        c.fillStyle = "#105640";
        c.fillRect(0, 0, 520, 160);
        c.strokeStyle = "white";
        c.lineWidth = 5;
        c.strokeRect(7, 7, 506, 146);
        c.fillStyle = "white";
        c.font = "bold 48px Arial";
        c.textAlign = "center";
        c.fillText(label, 260, 99);
      }),
    }),
    0,
    2.3,
    0.06,
  );
}
sign(99, 4, 0, 0, "←  SLOPE");
sign(83, 4, 0, 1.57, "HILL START");
sign(3, 16, 0, Math.PI, "PARKING  ←");
sign(84, 47, 0, Math.PI, "EXIT  ↑");
const room = new RoomEnvironment(),
  pmrem = new T.PMREMGenerator(renderer),
  studio = pmrem.fromScene(room, 0.04).texture;
room.dispose();
pmrem.dispose();
const models = new Map();
function vehicle(c) {
  const g = group(scene),
    { w, l, h, b, rear } = c,
    mid = l / 2 - rear,
    F = rear - l,
    B = rear,
    H = h * 0.61;
  let paint = new T.MeshStandardMaterial({
    color: [0xe8edf4, 0x7b98b9, 0xec4123][
      ["SUV", "Sedan", "Hatchback"].indexOf(c.type)
    ],
    metalness: 0.26,
    roughness: 0.28,
  });
  const sedan = c.type === "Sedan",
    suv = c.type === "SUV";
  const chrome = new T.MeshStandardMaterial({
    color: 0xbec6ce,
    metalness: 0.74,
    roughness: 0.24,
    envMap: studio,
  });
  const glass = new T.MeshStandardMaterial({
    color: 0x13212b,
    roughness: 0.15,
    metalness: 0.42,
    envMap: studio,
    envMapIntensity: 0.45,
    side: T.DoubleSide,
  });
  paint.envMap = studio;
  paint.side = T.DoubleSide;
  function bead(points, r, col) {
    return mesh(
      g,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v))),
        28,
        r,
        7,
        false,
      ),
      col,
      0,
      0,
      0,
    );
  }
  // Loft longitudinal cross sections with shoulder creases and wheel cutouts.
  function skin(rows, mat) {
    let geo = new T.BufferGeometry(),
      idx = [],
      n = rows[0].length;
    geo.setAttribute("position", new T.Float32BufferAttribute(rows.flat(2), 3));
    for (let i = 1; i < rows.length; i++)
      for (let j = 1; j < n; j++) {
        let k = i * n + j;
        idx.push(k - n - 1, k - 1, k, k - n - 1, k, k - n);
      }
    geo.setIndex(idx);
    geo.computeVertexNormals();
    mesh(g, geo, mat, 0, 0, 0);
  }
  let hood = F + l * (suv ? 0.29 : 0.31),
    tail = B - (sedan ? 0.73 : 0.13);
  let rows = [];
  for (let i = 0; i <= 160; i++) {
    let z = F + (l * i) / 160,
      D = Math.min(z - F, B - z),
      R = w * 0.5 - 0.108 * Math.max(0, 1 - D / 0.37) ** 2;
    let arch = Math.min(Math.abs(z), Math.abs(z + b));
    let low = arch < 0.372 ? 0.32 + Math.sqrt(0.372 ** 2 - arch ** 2) : 0.217;
    let y =
      H -
      0.126 * Math.max(0, (hood - z) / (hood - F)) ** 2 +
      (0.05 * (z - F)) / l;
    let edge = [
      [R - 0.034, low],
      [R - 0.009, Math.max(low + 0.012, 0.47)],
      [R, 0.744],
      [R - 0.014, y - 0.056],
      [R - 0.051, y - 0.002],
      [R * 0.74, y + 0.017],
    ];
    rows.push([
      ...edge.map(([x, h]) => [-x, h, z]),
      [0, y + 0.034, z],
      ...edge.reverse().map(([x, h]) => [x, h, z]),
    ]);
  }
  skin(rows, paint);
  for (let z of [F, B]) {
    let front = z === F;
    box(
      g,
      0,
      front ? 0.561 : H * 0.62,
      z + (front ? 0.092 : -0.092),
      w - 0.16,
      front ? H - 0.34 : H - 0.132,
      0.18,
      paint,
      0.071,
    );
    box(
      g,
      0,
      0.298,
      z + (front ? 0.128 : -0.128),
      w - 0.125,
      0.165,
      0.237,
      black,
      0.06,
    );
    box(
      g,
      0,
      0.26,
      z + (front ? 0.004 : -0.004),
      w * 0.64,
      0.044,
      0.04,
      chrome,
      0.018,
    );
  }
  let windshield = hood + (suv ? 0.61 : 0.76),
    back = tail - (sedan ? 0.68 : 0.235);
  let canopy = [
    [hood, H + 0.014, 0.935],
    [windshield - 0.15, h - 0.129, 0.848],
    [windshield, h - 0.058, 0.819],
    [back, h - 0.052, 0.815],
    [tail, H + 0.078, 0.926],
  ];
  function arc(z, y, f) {
    return [-1, -0.86, -0.48, 0, 0.48, 0.86, 1].map((t) => [
      w * 0.5 * f * t,
      y + 0.043 * (1 - t * t),
      z,
    ]);
  }
  skin(
    canopy.map((r) => arc(...r)),
    glass,
  );
  skin(
    [
      arc(windshield - 0.025, h - 0.05, 0.828),
      arc((windshield + back) / 2, h - 0.044, 0.84),
      arc(back + 0.04, h - 0.043, 0.832),
    ],
    paint,
  );
  if (suv)
    box(g, 0, h + 0.002, -mid + 0.05, w * 0.62, 0.014, 1.21, glass, 0.006);
  for (let side of [-1, 1]) {
    let contour = canopy.map(([z, y, f]) => [(side * f * w) / 2, y, z]);
    skin(
      contour.map(([x, y, z]) => [
        [side * 0.47 * w, H + 0.01 + (0.048 * (z - hood)) / (tail - hood), z],
        [x, y, z],
      ]),
      glass,
    );
    bead(contour, 0.029, paint);
    bead(
      [
        [side * w * 0.472, H + 0.015, hood],
        [side * w * 0.472, H + 0.04, -mid],
        [side * w * 0.47, H + 0.065, tail],
      ],
      0.012,
      chrome,
    );
    for (let t of [0.47, 0.84]) {
      let z = hood + (tail - hood) * t;
      bead(
        [
          [side * w * 0.47, H + 0.04, z],
          [side * w * 0.442, (H + h) / 2, z],
          [side * w * 0.411, h - 0.055, Math.min(z + 0.05, back)],
        ],
        t === 0.47 ? 0.055 : 0.025,
        black,
      );
    }
    if (suv)
      bead(
        [
          [side * 0.61, h - 0.02, windshield],
          [side * 0.61, h + 0.04, windshield + 0.25],
          [side * 0.61, h + 0.04, back - 0.17],
          [side * 0.61, h - 0.02, back],
        ],
        0.024,
        chrome,
      );
    for (let z of [hood + 0.03, -mid + 0.18, 0.49]) {
      bead(
        [
          [side * (w / 2 - 0.019), H - 0.025, z],
          [side * w * 0.501, 0.75, z],
          [side * (w / 2 - 0.009), z > 0.4 ? 0.53 : 0.31, z - 0.055],
        ],
        0.004,
        dark,
      );
    }
    box(
      g,
      side * (w / 2 - 0.023),
      0.247,
      -b / 2,
      0.064,
      0.121,
      b - 0.69,
      black,
      0.026,
    );
    for (let z of [-b, 0]) {
      let curve = Array.from({ length: 23 }, (_, i) => [
        side * (w / 2 - 0.003),
        0.32 + 0.375 * Math.sin((i * Math.PI) / 22),
        z + 0.375 * Math.cos((i * Math.PI) / 22),
      ]);
      bead(curve, suv ? 0.028 : 0.013, suv ? black : paint);
    }
  }
  for (let i = 0; i < 6; i++)
    box(
      g,
      0,
      0.496 + i * 0.04,
      F - 0.021,
      w * 0.53,
      0.011,
      0.018,
      i === 5 ? chrome : trim,
    );
  box(g, 0, H - 0.102, B + 0.01, w * 0.83, 0.053, 0.036, 0x640a12, 0.015);
  if (!sedan) {
    box(g, 0, h - 0.055, back + 0.08, w * 0.84, 0.064, 0.205, paint, 0.031);
    box(g, 0, h - 0.074, back + 0.185, 0.52, 0.025, 0.012, 0xbf1527);
    box(g, 0, H + 0.052, B - 0.053, w * 0.91, 0.094, 0.144, paint, 0.035);
  }
  for (let i = 0; i < 8; i++) {
    let u = 0.13 + i * 0.086;
    box(
      g,
      0,
      H + 0.078 + (h - 0.13 - H) * u + 0.034,
      tail + (back - tail) * u + 0.006,
      w * 0.655,
      0.004,
      0.005,
      dark,
    );
  }
  let badge = texture(512, 64, (ctx) => {
    ctx.textAlign = "center";
    ctx.fillStyle = "white";
    ctx.font = "bold 48px Arial";
    ctx.fillText(
      c.name.split(" ").slice(1).join(" ").toUpperCase().split("").join(" "),
      256,
      51,
    );
  });
  mesh(
    g,
    new T.PlaneGeometry(0.47, 0.059),
    new T.MeshBasicMaterial({ map: badge, transparent: true }),
    0,
    H - 0.185,
    B + 0.022,
  );
  let wheels = [],
    brakes = [],
    signals = [];
  for (let side of [-1, 1]) {
    box(
      g,
      side * w * 0.53,
      H + 0.17,
      -mid - 0.47,
      0.25,
      0.14,
      0.2,
      paint,
      0.06,
    );
    for (let z of [0, -b]) {
      let hub = group(g, side * (w / 2 - 0.095), 0.32, z),
        spin = group(hub);
      for (let [r, len, col] of [
        [0.33, 0.21, black],
        [0.22, 0.22, 0x9ca5ae],
        [0.17, 0.225, dark],
        [0.08, 0.23, white],
      ])
        mesh(
          spin,
          new T.CylinderGeometry(r, r, len, 28),
          col,
          0,
          0,
          0,
        ).rotation.z = Math.PI / 2;
      for (let i = 0; i < 10; i++) {
        let a = (i * Math.PI) / 5;
        box(
          spin,
          side * 0.117,
          0.119 * Math.cos(a),
          0.119 * Math.sin(a),
          0.014,
          0.16,
          0.027,
          chrome,
          0.005,
        ).rotation.x = a;
      }
      wheels.push({ spin, hub, side, z });
    }
    brakes.push(
      box(
        g,
        side * w * 0.325,
        H - 0.084,
        B - 0.015,
        w * 0.31,
        0.146,
        0.086,
        0xa50a15,
        0.032,
      ),
    );
    for (let z of [B, F])
      signals.push([
        side,
        box(
          g,
          side * w * 0.407,
          H - (z === F ? 0.171 : 0.056),
          z,
          0.13,
          0.05,
          0.08,
          0xe16b13,
        ),
      ]);
    box(
      g,
      side * w * 0.34,
      H - 0.202,
      F - 0.01,
      w * 0.23,
      0.129,
      0.059,
      black,
      0.024,
    );
    box(
      g,
      side * w * 0.34,
      H - 0.158,
      F - 0.044,
      w * 0.217,
      0.018,
      0.012,
      white,
      0.007,
    );
    for (let n of [0.3, 0.35])
      mesh(
        g,
        new T.CylinderGeometry(0.032, 0.032, 0.028, 18),
        chrome,
        side * w * n,
        H - 0.217,
        F - 0.04,
      ).rotation.x = 1.57;
    for (let z of [-mid - 0.03, -mid + 0.94])
      box(g, side * w * 0.5, H - 0.13, z, 0.032, 0.042, 0.21, 0x96a1b0);
  }
  box(g, 0, 0.64, F, w * 0.55, 0.35, 0.04, black);
  box(g, 0, H - 0.074, B, w * 0.43, 0.058, 0.03, black);
  box(g, 0, 0.38, B, w * 0.76, 0.063, 0.04, 0xadb6bf);
  mesh(
    g,
    new T.PlaneGeometry(0.54, 0.13),
    new T.MeshBasicMaterial({
      map: texture(270, 65, (c) => {
        c.fillStyle = "white";
        c.fillRect(0, 0, 270, 65);
        c.fillStyle = "black";
        c.font = "bold 43px Arial";
        c.fillText("GJ 01 LAB", 29, 50);
      }),
    }),
    0,
    0.546,
    B + 0.042,
  );
  shade(g, 0, -mid, w * 2, l * 1.6);
  models.set(c, { g, wheels, brakes, signals });
  return models.get(c);
}
export function render(p, mode) {
  let { x, z, a, c } = p;
  let { g, wheels, brakes, signals } = models.get(c) || vehicle(c);
  models.forEach((m) => (m.g.visible = m.g === g && mode !== "seat"));
  let Y = height(x, z),
    slope = Math.atan2(
      height(x + c.b * Math.sin(a), z - c.b * Math.cos(a)) - Y,
      c.b,
    );
  g.position.set(x, Y + 0.012, z);
  g.rotation.set(slope + p.pitch, -a, 0, "YXZ");
  for (let w of wheels) {
    w.hub.rotation.y = w.z ? -wheel(p, w.side) : 0;
    w.spin.rotation.x = -p.rot;
  }
  for (let b of brakes) b.material.emissive.setHex(p.brake ? 0xff1818 : 0);
  for (let [side, m] of signals)
    m.material.emissive.setHex(
      p.signal === side && Date.now() % 900 < 450 ? 0xffaa00 : 0,
    );
  let point = (r, h, f) =>
    new T.Vector3(r, h, -f).applyQuaternion(g.quaternion).add(g.position);
  if (cam.view?.enabled) cam.clearViewOffset();
  cam.up.set(0, 1, 0);
  if (mode === "top") {
    cam.position.copy(point(0, 14, 3));
    cam.up.set(Math.sin(a), 0, -Math.cos(a));
    cam.lookAt(point(0, 0, 3));
  } else if (mode === "seat") {
    cam.position.copy(point(0.34, c.h - 0.31, 1));
    cam.lookAt(point(0.34, c.h - 1.52, 10));
  } else if (mode === "preview") {
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      -innerWidth * 0.19,
      0,
      innerWidth,
      innerHeight,
    );
    cam.position.copy(point(4, 2.3, 5.7));
    cam.lookAt(point(0, 0.7, 1.25));
  } else {
    cam.position.copy(point(4, 3.25, -5.6));
    cam.lookAt(point(-2.3, 0.64, 2.3));
  }
  interior.visible = mode === "seat";
  if (interior.visible) cockpit(p, point, g);
  renderer.render(scene, cam);
}
const interior = group(scene);
const trim = 0x293342;
box(interior, 0, -0.48, -0.72, 1.95, 0.49, 0.5, trim, 0.09);
box(interior, 0, -0.29, -0.74, 1.92, 0.068, 0.52, black, 0.032);
for (let x of [-0.78, 0.78]) {
  box(interior, x, -0.08, -0.63, 0.065, 1.3, 0.13, dark).rotation.x = 0.39;
  box(interior, x, -0.38, -0.6, 0.22, 0.105, 0.04, black);
}
for (let x of [-0.4, 0.35])
  box(interior, x, -0.36, 0.28, 0.48, 0.85, 0.26, black, 0.09);
box(interior, 0, -0.45, -0.54, 0.28, 0.2, 0.05, black);
for (let x of [-0.09, 0, 0.09])
  box(interior, x, -0.39, -0.502, 0.05, 0.024, 0.03, white);
box(interior, 0, -0.57, -0.24, 0.07, 0.19, 0.07, black, 0.03);
let steering = group(interior, 0.34, -0.24, -0.455);
mesh(steering, new T.TorusGeometry(0.174, 0.019, 12, 56), black, 0, 0, 0);
for (let a of [0, Math.PI, Math.PI * 1.5])
  box(
    steering,
    0.093 * Math.cos(a),
    0.093 * Math.sin(a),
    0,
    0.165,
    0.031,
    0.034,
    trim,
  ).rotation.z = a;
box(steering, 0, 0, 0, 0.124, 0.08, 0.046, black, 0.022);
const dial = texture(768, 240, () => {});
mesh(
  interior,
  new T.PlaneGeometry(0.268, 0.084),
  new T.MeshBasicMaterial({ map: dial }),
  0.34,
  -0.19,
  -0.619,
);
let mirror = new T.WebGLRenderTarget(512, 128),
  rearCam = new T.PerspectiveCamera(22, 4, 0.1, 160);
box(interior, 0.183, 0.11, -0.55, 0.246, 0.073, 0.036, black, 0.012);
mesh(
  interior,
  new T.PlaneGeometry(0.226, 0.057),
  new T.MeshBasicMaterial({ map: mirror.texture, side: T.DoubleSide }),
  0.183,
  0.11,
  -0.53,
).scale.x = -1;
const marker = group(scene);
mesh(
  marker,
  new T.ConeGeometry(0.24, 0.42, 5),
  new T.MeshBasicMaterial({ color: 0xffbe09 }),
  0,
  0.84,
  0,
).rotation.x = Math.PI;
mesh(
  marker,
  new T.RingGeometry(0.81, 0.96, 48),
  new T.MeshBasicMaterial({ color: 0xffcf21, side: T.DoubleSide }),
  0,
  0.06,
  0,
).rotation.x = -Math.PI / 2;
export function goal(coords) {
  marker.visible = !!coords;
  if (coords) {
    let [x, z] = coords;
    marker.position.set(x / 15, height(x / 15, z / 15), z / 15);
  }
}
// Each side mirror uses a separate rear-facing camera just outside the body.
const sides = [-1, 1].map((side) => {
  let rt = new T.WebGLRenderTarget(192, 112);
  let lens = new T.PerspectiveCamera(41, 192 / 112, 0.08, 100);
  let holder = group(interior, 0.34 + side * 0.32, -0.087, -0.51);
  box(holder, 0, 0, 0, 0.137, 0.088, 0.03, black, 0.016);
  mesh(
    holder,
    new T.PlaneGeometry(0.122, 0.073),
    new T.MeshBasicMaterial({ map: rt.texture, side: T.DoubleSide }),
    0,
    0,
    0.017,
  ).scale.x = -1;
  return { rt, lens, side };
});
function cockpit(p, point, g) {
  interior.position.copy(point(0, p.c.h - 0.31, 1));
  interior.quaternion.copy(g.quaternion);
  steering.rotation.z = -p.s * 8;
  instruments(p);
  rearCam.position.copy(point(0, p.c.h - 0.36, -1));
  rearCam.lookAt(point(0, 0.5, -13));
  interior.visible = false;
  for (let { rt, lens, side } of sides) {
    lens.position.copy(point(side * p.c.w * 0.55, 1, 1));
    lens.lookAt(point(side * 2.2, 0.1, -5));
    renderer.setRenderTarget(rt);
    renderer.render(scene, lens);
  }
  renderer.setRenderTarget(mirror);
  renderer.render(scene, rearCam);
  renderer.setRenderTarget(null);
  interior.visible = true;
}
const trims = new Map();
function buildTrim(c) {
  let dash = group(interior),
    suv = c.type === "SUV",
    sedan = c.type === "Sedan";
  let finish = sedan ? 0xb6a58d : suv ? 0x465767 : 0x84291e;
  let metal = new T.MeshStandardMaterial({
    color: 0xadb6c0,
    envMap: studio,
    metalness: 0.81,
    roughness: 0.32,
  });
  box(dash, 0, -0.316, -0.532, 1.78, 0.165, 0.098, finish, 0.035);
  box(dash, 0, -0.29, -0.476, 1.68, 0.007, 0.015, metal, 0.003);
  box(dash, 0.34, -0.202, -0.692, 0.39, 0.166, 0.093, black, 0.042);
  box(dash, 0.34, -0.148, -0.673, 0.385, 0.032, 0.127, trim, 0.015);
  let center = suv ? -0.195 : sedan ? -0.2 : -0.195;
  let width = suv ? 0.297 : sedan ? 0.236 : 0.207;
  let screen = group(dash, 0.049, center, -0.555);
  screen.rotation.y = 0.19;
  box(screen, 0, 0, 0, width + 0.019, 0.148, 0.046, black, 0.014);
  let nav = texture(600, 304, (ctx) => {
    ctx.fillStyle = "#101d29";
    ctx.fillRect(0, 0, 600, 304);
    ctx.font = "bold 30px Arial";
    ctx.fillStyle = "#f1f7ff";
    ctx.fillText(c.name, 27, 40);
    ctx.strokeStyle = "#7f9eba";
    ctx.lineWidth = 14;
    ctx.lineJoin = "round";
    for (let row of paths) {
      ctx.beginPath();
      for (let v of row) ctx.lineTo(v.x * 0.33 + 20, v.z * 0.29 + 45);
      ctx.stroke();
    }
    ctx.fillStyle = "#ffcc32";
    ctx.fillRect(505, 252, 19, 19);
  });
  mesh(
    screen,
    new T.PlaneGeometry(width, 0.125),
    new T.MeshBasicMaterial({ map: nav }),
    0,
    0,
    0.024,
  );
  for (let x of [0.651, -0.58, 0.02]) {
    let y = x === 0.02 ? center - 0.127 : -0.236;
    let vent = group(dash, x, y, -0.465);
    if (!suv && !sedan && x !== 0.02) {
      mesh(vent, new T.TorusGeometry(0.049, 0.006, 8, 28), metal, 0, 0, 0);
      mesh(vent, new T.CircleGeometry(0.048, 24), black, 0, 0, 0);
    } else
      box(vent, 0, 0, 0, x === 0.02 ? 0.24 : 0.156, 0.061, 0.025, black, 0.012);
    for (let i = -2; i <= 2; i++)
      box(
        vent,
        0,
        i * 0.009,
        0.014,
        x === 0.02 ? 0.215 : sedan || suv ? 0.129 : 0.079,
        0.003,
        0.005,
        trim,
      );
    box(vent, 0, 0, 0.02, 0.028, 0.007, 0.011, metal);
  }
  let wheelTrim = group(steering);
  for (let s of [-1, 1]) {
    box(wheelTrim, s * 0.099, 0, 0.014, 0.077, 0.045, 0.02, metal, 0.009);
    box(wheelTrim, s * 0.099, 0.005, 0.024, 0.067, 0.036, 0.01, black, 0.004);
    for (let j = -1; j <= 1; j++)
      box(
        wheelTrim,
        s * 0.098,
        j * 0.009 + 0.006,
        0.031,
        j ? 0.024 : 0.011,
        0.002,
        0.004,
        white,
      );
    box(
      wheelTrim,
      s * 0.053,
      -0.099,
      0.002,
      0.016,
      0.149,
      0.024,
      metal,
      0.007,
    ).rotation.z = s * 0.35;
  }
  box(wheelTrim, 0, 0, 0.018, sedan ? 0.14 : 0.12, 0.092, 0.037, black, 0.017);
  let emblem = mesh(
    wheelTrim,
    new T.TorusGeometry(0.018, 0.0025, 8, 24),
    metal,
    0,
    0.008,
    0.039,
  );
  emblem.scale.y = sedan ? 0.95 : 0.65;
  for (let s of [-1, 1])
    box(wheelTrim, s * 0.006, 0.008, 0.039, 0.0025, 0.017, 0.002, metal);
  box(wheelTrim, 0, 0.008, 0.039, 0.013, 0.002, 0.002, metal);
  for (let i = -1; i <= 1; i++)
    mesh(
      dash,
      new T.CylinderGeometry(0.024, 0.024, 0.02, 24),
      metal,
      0.025 + i * 0.075,
      -0.398,
      -0.434,
    ).rotation.x = 1.57;
  let selector = box(
    dash,
    0.04,
    -0.436,
    -0.302,
    0.058,
    0.093,
    0.074,
    black,
    0.02,
  );
  box(dash, 0.04, -0.51, -0.304, 0.146, 0.055, 0.215, metal, 0.02);
  return { dash, wheelTrim, selector };
}
function instruments(p) {
  if (!trims.has(p.c)) trims.set(p.c, buildTrim(p.c));
  trims.forEach(({ dash, wheelTrim, selector }, c) => {
    dash.visible = wheelTrim.visible = c === p.c;
    selector.position.z = -0.355 + 0.028 * "PRND".indexOf(p.gear);
  });
  let ctx = dial.image.getContext("2d"),
    speed = Math.abs(p.v) * 3.6;
  ctx.fillStyle = "#06111e";
  ctx.fillRect(0, 0, 768, 240);
  ctx.textAlign = "center";
  let accent =
    p.c.type === "SUV"
      ? "#57dbff"
      : p.c.type === "Sedan"
        ? "#b3daff"
        : "#ff7543";
  for (let x of [119, 649]) {
    let ratio =
      x === 119
        ? speed / 80
        : Math.min(1, 0.12 + p.pedal * 0.54 + speed * 0.005);
    ctx.save();
    ctx.translate(x, 121);
    for (let i = 0; i <= 40; i++) {
      ctx.save();
      ctx.rotate(-2.4 + (4.8 * i) / 40);
      ctx.fillStyle = i / 40 <= ratio ? accent : "#526274";
      ctx.fillRect(-3, -102, 6, i % 5 ? 11 : 21);
      ctx.restore();
    }
    ctx.rotate(-2.4 + 4.8 * ratio);
    ctx.fillStyle = "#ff5636";
    ctx.fillRect(-3, -83, 6, 94);
    ctx.restore();
    ctx.font = "20px Arial";
    ctx.fillStyle = "white";
    ctx.fillText(x === 119 ? "km/h" : "LOAD", x, 186);
  }
  ctx.font = "bold 96px Arial";
  ctx.fillText(Math.round(speed), 355, 133);
  ctx.font = "bold 52px Arial";
  ctx.fillStyle = accent;
  ctx.fillText(p.gear, 467, 125);
  ctx.font = "26px Arial";
  ctx.fillText("km/h", 355, 179);
  if (p.signal && Date.now() % 900 < 450) {
    ctx.fillStyle = "#62ff65";
    ctx.fillText(p.signal > 0 ? "▶" : "◀", 384 + p.signal * 106, 56);
  }
  dial.needsUpdate = true;
}
