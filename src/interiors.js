import * as T from "three";
import { cluster, revs } from "./cluster.js";
import { paths, scale } from "./course.js";
import { rearFeed } from "./vision.js";

// All dimensions in metres, local X to the right, Z towards the driver.
export function createCockpit(
  c,
  {
    dash,
    steering,
    mesh,
    box,
    group,
    texture,
    leather,
    satin,
    seal,
    backup,
    studio,
  },
) {
  const suv = c.type === "SUV",
    city = c.type === "Sedan",
    compact = !city && !suv;
  const black = 0x111419,
    charcoal = 0x272831,
    ivory = 0xe4c99f,
    grey = 0xbfc7cf;
  const piano = new T.MeshStandardMaterial({
    color: 0x090b10,
    metalness: 0.24,
    roughness: 0.19,
    envMap: studio,
    envMapIntensity: 0.3,
  });
  const chrome = new T.MeshStandardMaterial({
    color: 0xf3f8ff,
    metalness: 0.82,
    roughness: 0.17,
    envMap: studio,
    envMapIntensity: 1.65,
  });
  const sheet = (parent, x, y, z, w, h, t) => {
    return mesh(
      parent,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: t,
        transparent: true,
        side: T.DoubleSide,
      }),
      x,
      y,
      z,
    );
  };
  function label(g, x, y, z, w, h, str, col = "#f6fbff") {
    const t = texture(384, 80, (ctx) => {
      ctx.fillStyle = col;
      ctx.font = "bold 55px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(str, 192, 43, 374);
    });
    return sheet(g, x, y, z, w, h, t);
  }
  // A moulded part with tangent corners, bevel and a flat front at z.
  function mould(parent, pts, z, depth, col, r = 0.005, b = 0.002) {
    const shape = new T.Shape();
    const corners = pts.map(([x, y], i) => {
      function to(j) {
        const [u, v] = pts[(i + j + pts.length) % pts.length];
        const f = Math.min(0.46, r / Math.hypot(u - x, v - y));
        return [x + (u - x) * f, y + (v - y) * f];
      }
      return [to(-1), [x, y], to(1)];
    });
    shape.moveTo(...corners[0][0]);
    for (const [a, o, d] of corners) {
      shape.lineTo(...a);
      shape.quadraticCurveTo(...o, ...d);
    }
    shape.closePath();
    return mesh(
      parent,
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: b > 0,
        bevelThickness: b,
        bevelSize: b,
        bevelSegments: 3,
        curveSegments: 5,
      }),
      col,
      0,
      0,
      z - depth - b,
    );
  }
  function cylinder(g, x, y, z, r, len, col) {
    const m = mesh(g, new T.CylinderGeometry(r, r, len, 48), col, x, y, z);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function ring(g, x, y, z, r, t, col) {
    return mesh(g, new T.TorusGeometry(r, t, 10, 64), col, x, y, z);
  }
  function pipe(g, points, r, col, closed = false) {
    const path = new T.CatmullRomCurve3(
      points.map((a) => new T.Vector3(...a)),
      closed,
    );
    return mesh(
      g,
      new T.TubeGeometry(path, closed ? 128 : 26, r, 12, closed),
      col,
      0,
      0,
      0,
    );
  }
  const wheel = group(steering);
  // Wheel rim and separate sculpted spoke assemblies. The Creta has a flat chord.
  const rim = [];
  for (let i = 0; i < 96; i++) {
    let a = (i * Math.PI) / 48,
      x = Math.cos(a) * 0.172,
      y = Math.sin(a) * 0.172;
    rim.push([x, suv ? Math.max(-0.149, y) : y, 0]);
  }
  pipe(wheel, rim, 0.0185, leather, true);
  pipe(
    wheel,
    rim.map(([x, y]) => [x * 0.924, y * 0.924, 0.013]),
    0.00086,
    0x74747a,
    true,
  );
  for (let s of [-1, 1]) {
    let grip = group(wheel);
    grip.scale.x = s;
    mould(
      grip,
      [
        [0.148, 0.045],
        [0.17, 0.069],
        [0.183, 0.026],
        [0.17, -0.043],
        [0.146, -0.019],
        [0.137, 0.024],
      ],
      0.013,
      0.023,
      leather,
      0.012,
      0.004,
    );
    if (suv) {
      mould(
        grip,
        [
          [0.025, -0.092],
          [0.111, -0.13],
          [0.153, -0.065],
          [0.163, 0.03],
          [0.12, 0.043],
          [0.048, 0.034],
          [0.05, 0.006],
          [0.135, -0.007],
          [0.112, -0.113],
          [0.031, -0.075],
        ],
        0.013,
        0.012,
        satin,
        0.015,
        0.003,
      );
      mould(
        grip,
        [
          [0.049, 0.048],
          [0.136, 0.042],
          [0.158, -0.006],
          [0.142, -0.023],
          [0.056, -0.015],
        ],
        0.022,
        0.031,
        black,
        0.011,
      );
    } else if (city) {
      mould(
        grip,
        [
          [0.034, 0.044],
          [0.143, 0.017],
          [0.161, -0.03],
          [0.145, -0.057],
          [0.061, -0.043],
        ],
        0.019,
        0.032,
        satin,
        0.013,
      );
      mould(
        grip,
        [
          [0.049, 0.039],
          [0.14, 0.011],
          [0.156, -0.028],
          [0.145, -0.052],
          [0.052, -0.035],
        ],
        0.022,
        0.02,
        black,
        0.011,
      );
    } else {
      mould(
        grip,
        [
          [0.047, 0.047],
          [0.151, 0.037],
          [0.166, -0.02],
          [0.096, -0.045],
          [0.047, -0.136],
          [0.089, -0.147],
          [0.14, -0.078],
          [0.157, -0.017],
          [0.124, -0.028],
          [0.061, -0.136],
          [0.034, -0.076],
        ],
        0.011,
        0.024,
        black,
        0.006,
      );
      mould(
        grip,
        [
          [0.034, 0.05],
          [0.136, 0.035],
          [0.16, -0.017],
          [0.096, -0.043],
          [0.043, -0.123],
          [0.02, -0.096],
        ],
        0.019,
        0.027,
        leather,
        0.013,
      );
    }
    const bank = group(
      wheel,
      s * (compact ? 0.118 : 0.112),
      suv ? 0.011 : city ? -0.012 : 0.005,
      0.025,
    );
    bank.rotation.z = city ? -0.22 * s : -0.048 * s;
    let w = compact ? 0.046 : 0.075;
    box(bank, 0, 0, 0, w, 0.045, 0.009, black, 0.006);
    if (!compact || s === -1) {
      let keys =
        s === -1
          ? ["MODE", "+", "VOL", "−"]
          : city
            ? ["MAIN", "+", "RES", "SET"]
            : ["OK", "▲", "SET", "▼"];
      for (let j = 0; j < 4; j++) {
        let x = ((j % 2) - 0.5) * w * 0.48,
          y = j < 2 ? 0.0105 : -0.0105;
        box(bank, x, y, 0.005, w * 0.45, 0.018, 0.005, piano, 0.002);
        label(bank, x, y, 0.008, w * 0.4, 0.011, keys[j]);
      }
      box(bank, 0, 0, 0.008, w * 0.8, 0.0025, 0.002, satin);
    } else {
      box(bank, 0, 0, 0.005, 0.013, 0.031, 0.004, 0x36393c, 0.003);
    }
    if (city) {
      box(wheel, s * 0.115, -0.054, 0.005, 0.066, 0.023, 0.029, black, 0.007);
      label(
        wheel,
        s * 0.115,
        -0.054,
        0.021,
        0.056,
        0.011,
        s === 1 ? "CANCEL   LKAS" : "☎   ◀   ▶",
      );
    }
    if (!compact)
      box(
        wheel,
        s * 0.139,
        0.006,
        -0.043,
        0.019,
        0.051,
        0.012,
        black,
        0.007,
      ).rotation.z = -s * 0.18;
  }
  if (city) {
    mould(
      wheel,
      [
        [-0.083, -0.041],
        [-0.046, -0.147],
        [-0.035, -0.167],
        [0.035, -0.167],
        [0.046, -0.147],
        [0.083, -0.041],
      ],
      0.012,
      0.032,
      satin,
      0.017,
      0.004,
    );
    mould(
      wheel,
      [
        [-0.057, -0.048],
        [-0.026, -0.137],
        [0.026, -0.137],
        [0.057, -0.048],
      ],
      0.017,
      0.021,
      black,
      0.014,
    );
  }
  if (suv) {
    let pad = mesh(
      wheel,
      new T.SphereGeometry(1, 56, 36),
      leather,
      0,
      -0.005,
      0.027,
    );
    pad.scale.set(0.086, 0.072, 0.029);
    let seam = ring(wheel, 0, -0.005, 0.04, 0.071, 0.0013, 0x454751);
    seam.scale.y = 0.913;
  } else {
    let pts = city
      ? [
          [-0.083, 0.047],
          [-0.048, 0.069],
          [0.048, 0.069],
          [0.083, 0.047],
          [0.075, -0.033],
          [0.03, -0.089],
          [-0.03, -0.089],
          [-0.075, -0.033],
        ]
      : [
          [-0.082, 0.044],
          [0, 0.062],
          [0.082, 0.044],
          [0.058, -0.051],
          [0.038, -0.078],
          [-0.038, -0.078],
          [-0.058, -0.051],
        ];
    mould(
      wheel,
      pts.map(([x, y]) => [x, y * 0.885 - 0.005]),
      0.048,
      0.047,
      leather,
      0.037,
      0.009,
    );
  }
  label(
    wheel,
    0,
    -0.044,
    0.054,
    0.065,
    0.011,
    city ? "SRS AIRBAG" : "AIRBAG",
    "#9da1a7",
  );
  // Raised metal badges use independent silhouettes.
  let badge = group(wheel, 0, city ? 0.012 : 0.008, suv ? 0.057 : 0.05);
  if (city) {
    box(badge, 0, 0, -0.002, 0.063, 0.05, 0.005, piano, 0.004);
    let outline = [
      [-0.031, 0.019, 0],
      [0, 0.023, 0],
      [0.031, 0.019, 0],
      [0.027, -0.019, 0],
      [0, -0.022, 0],
      [-0.027, -0.019, 0],
    ];
    pipe(badge, outline, 0.0023, chrome, true);
    mould(
      badge,
      [
        [-0.022, 0.02],
        [-0.015, 0.02],
        [-0.011, 0.005],
        [0.011, 0.005],
        [0.015, 0.02],
        [0.022, 0.02],
        [0.018, -0.021],
        [0.011, -0.021],
        [0.01, -0.004],
        [-0.01, -0.004],
        [-0.011, -0.021],
        [-0.018, -0.021],
      ],
      0.003,
      0.002,
      chrome,
      0.004,
      0.0007,
    );
  } else {
    let rim = ring(badge, 0, 0, 0, 0.032, 0.0022, chrome);
    rim.scale.y = 0.507;
    for (let s of [-1, 1]) {
      let m = mesh(
        badge,
        new T.SphereGeometry(1, 24, 10),
        chrome,
        s * 0.014,
        0,
        0,
      );
      m.scale.set(0.004, 0.014, 0.002);
      m.rotation.z = -0.44;
    }
    const bar = mesh(badge, new T.SphereGeometry(1, 24, 10), chrome, 0, 0, 0);
    bar.scale.set(0.015, 0.0038, 0.002);
    bar.rotation.z = 0.17;
  }
  // Centre stack and HVAC assemblies
  function vent(x, y, z, w, h, round = false) {
    const v = group(dash, x, y, z);
    if (round) {
      cylinder(v, 0, 0, 0, w / 2, 0.016, seal);
      ring(v, 0, 0, 0.009, w / 2, 0.004, satin);
      ring(v, 0, 0, 0.011, w * 0.44, 0.003, black);
    } else if (city) {
      const shape = [
        [-0.53, 0.46],
        [0.34, 0.52],
        [0.55, 0.26],
        [0.38, -0.5],
        [-0.4, -0.5],
        [-0.54, 0.13],
      ];
      mould(
        v,
        shape.map(([u, v]) => [u * w, v * h]),
        0.003,
        0.022,
        satin,
        0.021,
      );
      mould(
        v,
        shape.map(([u, v]) => [u * (w - 0.015), v * (h - 0.016)]),
        0.007,
        0.014,
        seal,
        0.016,
      );
    } else box(v, 0, 0, 0, w, h, 0.018, piano, 0.011);
    for (let i = -2; i <= 2; i++) {
      let l = round ? Math.sqrt(1 - (0.31 * i) ** 2) * w * 0.89 : w * 0.79;
      box(v, 0, i * h * 0.148, 0.011, l, 0.003, 0.009, 0x323334, 0.001);
    }
    box(v, 0, 0, 0.016, Math.min(0.047, w * 0.38), 0.007, 0.008, satin, 0.002);
  }
  function knob(x, y, z, r) {
    cylinder(dash, x, y, z, r, 0.023, satin);
    cylinder(dash, x, y, z + 0.008, r * 0.91, 0.022, black);
    ring(dash, x, y, z + 0.021, r * 0.8, 0.0013, satin);
    box(dash, x, y + r * 0.66, z + 0.021, 0.003, r * 0.2, 0.004, 0xf8f9fd);
  }
  function bank(x, y, z, width, labels) {
    let step = width / labels.length;
    labels.forEach((str, i) => {
      const px = x + (i - (labels.length - 1) / 2) * step;
      box(dash, px, y, z, step - 0.002, 0.022, 0.009, black, 0.002);
      label(
        dash,
        px,
        y,
        z + 0.005,
        Math.min(step * 0.88, str.length * 0.006 + 0.004),
        0.011,
        str,
        str === "△" ? "#ff5d54" : "#edeff4",
      );
    });
  }
  box(dash, 0, -0.368, -0.676, 1.65, 0.298, 0.37, leather, 0.051);
  box(dash, 0, -0.185, -0.729, 1.61, 0.128, 0.367, suv ? grey : leather, 0.053);
  let sx = 0,
    sy,
    sz,
    w,
    h;
  if (suv) {
    // Twin displays in a continuous graphite surround. Recessed horizontal blades
    // and the champagne-coloured return sit below the glass.
    box(dash, 0, -0.205, -0.59, 1.59, 0.175, 0.162, grey, 0.042);
    box(dash, 0.168, -0.158, -0.554, 0.685, 0.166, 0.088, 0x785b52, 0.016);
    box(dash, 0.168, -0.158, -0.546, 0.68, 0.161, 0.081, piano, 0.015);
    box(dash, -0.377, -0.283, -0.509, 0.564, 0.065, 0.061, 0x514640, 0.019);
    box(
      dash,
      -0.386,
      -0.302,
      -0.467,
      0.534,
      0.004,
      0.012,
      new T.MeshBasicMaterial({ color: 0xe9bda0 }),
    );
    vent(-0.466, -0.193, -0.506, 0.461, 0.054);
    vent(0.644, -0.194, -0.507, 0.2, 0.053);
    box(dash, 0.126, -0.261, -0.505, 0.561, 0.044, 0.038, seal, 0.009);
    for (let i = -4; i < 9; i++)
      box(
        dash,
        0.05 + i * 0.044,
        -0.262,
        -0.483,
        0.003,
        0.029,
        0.006,
        0x37383b,
      );
    box(dash, 0.126, -0.263, -0.48, 0.54, 0.004, 0.008, satin);
    for (let i of [-0.069, 0.073])
      box(dash, i, -0.266, -0.471, 0.044, 0.009, 0.023, satin, 0.003);
    box(dash, 0, -0.374, -0.47, 0.347, 0.171, 0.084, black, 0.019);
    bank(0, -0.312, -0.424, 0.308, ["MAP", "NAV", "★", "△", "◀", "▶", "SETUP"]);
    box(dash, 0, -0.355, -0.42, 0.191, 0.044, 0.015, piano, 0.006);
    label(dash, 0, -0.355, -0.409, 0.17, 0.027, "22.0    AUTO     22.0");
    for (let s of [-1, 1]) knob(0.128 * s, -0.355, -0.419, 0.022);
    bank(0, -0.391, -0.414, 0.307, ["AUTO", "A/C", "−", "+", "OFF", "SYNC"]);
    bank(0, -0.42, -0.414, 0.308, ["FRONT", "REAR", "MODE", "AIR", "DUAL"]);
    sx = -0.012;
    sy = -0.159;
    sz = -0.5;
    w = 0.276;
    h = 0.123;
  } else if (city) {
    // The City has tall polygonal end vents and a very narrow woodgrain strip.
    const wood = texture(512, 64, (ctx) => {
      ctx.fillStyle = "#392b25";
      ctx.fillRect(0, 0, 512, 64);
      for (let j = 0; j < 45; j++) {
        ctx.strokeStyle = j % 2 ? "#130f0e78" : "#88664b55";
        ctx.beginPath();
        ctx.moveTo(0, j * 1.47);
        ctx.bezierCurveTo(156, j * 1.7, 236, j * 1.46 - 12, 512, j * 1.56);
        ctx.stroke();
      }
    });
    box(dash, -0.015, -0.262, -0.558, 1.589, 0.159, 0.117, leather, 0.037);
    box(dash, -0.011, -0.333, -0.535, 1.585, 0.093, 0.145, ivory, 0.029);
    sheet(dash, -0.398, -0.271, -0.492, 0.492, 0.043, wood);
    box(dash, -0.43, -0.292, -0.482, 0.56, 0.006, 0.008, satin);
    box(dash, -0.412, -0.336, -0.461, 0.47, 0.002, 0.003, 0xb29670);
    for (let x of [-0.634, -0.226, 0.099, 0.648])
      vent(x, -0.22, Math.abs(x) > 0.4 ? -0.505 : -0.47, 0.091, 0.16);
    box(dash, -0.063, -0.229, -0.475, 0.246, 0.182, 0.068, piano, 0.013);
    bank(-0.063, -0.294, -0.439, 0.196, ["HOME", "AUDIO", "◀", "▶", "BACK"]);
    box(dash, -0.063, -0.361, -0.474, 0.298, 0.091, 0.084, black, 0.021);
    for (let i = -1; i <= 1; i++)
      knob(i * 0.089 - 0.063, -0.361, -0.429, 0.031);
    label(dash, -0.063, -0.362, -0.405, 0.045, 0.025, "22.0");
    label(dash, -0.152, -0.362, -0.405, 0.042, 0.02, "AUTO");
    label(dash, 0.026, -0.362, -0.405, 0.039, 0.02, "A/C");
    bank(-0.063, -0.431, -0.456, 0.208, ["USB", "12V", "USB"]);
    bank(-0.063, -0.128, -0.473, 0.068, ["△"]);
    sx = -0.065;
    sy = -0.213;
    sz = -0.438;
    w = 0.209;
    h = 0.121;
  } else {
    // The Grand i10's beige moulding wraps around the tapered centre stack.
    box(dash, 0, -0.267, -0.571, 1.54, 0.201, 0.162, ivory, 0.053);
    box(dash, 0, -0.17, -0.635, 1.52, 0.076, 0.198, leather, 0.034);
    mould(
      dash,
      [
        [-0.286, -0.143],
        [0.146, -0.143],
        [0.122, -0.258],
        [0.042, -0.323],
        [-0.186, -0.323],
        [-0.262, -0.258],
      ],
      -0.459,
      0.072,
      black,
      0.043,
      0.007,
    );
    for (let side of [-1, 1]) {
      vent(side * 0.157 - 0.068, -0.204, -0.443, 0.094, 0.094, true);
      vent(side * 0.615, -0.231, -0.49, 0.098, 0.098, true);
    }
    box(dash, -0.068, -0.212, -0.446, 0.219, 0.127, 0.041, piano, 0.009);
    bank(-0.068, -0.288, -0.435, 0.17, ["RADIO", "△", "MEDIA"]);
    for (let s of [-1, 1]) knob(s * 0.105 - 0.068, -0.285, -0.441, 0.014);
    box(dash, -0.068, -0.393, -0.51, 0.332, 0.17, 0.126, ivory, 0.04);
    mould(
      dash,
      [
        [-0.223, -0.33],
        [0.087, -0.33],
        [0.044, -0.421],
        [-0.18, -0.421],
      ],
      -0.421,
      0.06,
      charcoal,
      0.04,
      0.006,
    );
    for (let i = -1; i <= 1; i++)
      knob(i * 0.093 - 0.068, -0.373, -0.421, 0.031);
    sx = -0.068;
    sy = -0.212;
    sz = -0.423;
    w = 0.191;
    h = 0.109;
  }

  // Integrated gauges. Recessed twin/three dial hoods on the City and Grand i10.
  let dialZ = suv ? -0.5 : -0.482;
  if (!suv) {
    const hood = group(dash, 0.34, -0.154, dialZ);
    const contour = city
      ? [
          [-0.182, -0.077],
          [-0.17, 0.04],
          [-0.121, 0.094],
          [0.106, 0.094],
          [0.172, 0.041],
          [0.185, -0.077],
        ]
      : [
          [-0.172, -0.076],
          [-0.153, 0.022],
          [-0.068, 0.08],
          [0, 0.099],
          [0.068, 0.08],
          [0.153, 0.022],
          [0.172, -0.076],
        ];
    mould(hood, contour, 0.008, 0.085, leather, 0.04, 0.009);
    mould(
      hood,
      contour.map(([x, y]) => [x * 0.95, y * 0.91]),
      0.011,
      0.018,
      seal,
      0.032,
    );
    pipe(
      hood,
      contour.map(([x, y]) => [x, y, 0.014]),
      0.006,
      city ? satin : black,
    );
    dialZ += 0.015;
  }
  const instrument = texture(1200, 500, () => {});
  instrument.generateMipmaps = false;
  instrument.minFilter = T.LinearFilter;
  const dials = sheet(
    dash,
    0.345,
    suv ? -0.161 : -0.15,
    dialZ,
    0.264,
    0.108,
    instrument,
  );
  dials.material.transparent = false;
  if (!suv) {
    const rings = city
      ? [
          [-0.073, 0, 0.052],
          [0.073, 0, 0.052],
        ]
      : [
          [-0.089, -0.005, 0.04],
          [0, 0, 0.054],
          [0.089, -0.005, 0.04],
        ];
    for (let [x, y, r] of rings)
      ring(
        dash,
        0.345 + x * 0.96,
        -0.15 + y,
        dialZ + 0.001,
        r * 0.96,
        0.0016,
        satin,
      );
  }
  const nav = texture(800, 420, (ctx) => {
    ctx.fillStyle = compact ? "#111d2b" : city ? "#0e2034" : "#10131b";
    ctx.fillRect(0, 0, 800, 420);
    ctx.fillStyle = suv ? "#c9ecff" : "white";
    ctx.font = "600 31px Arial";
    ctx.fillText(
      suv
        ? "Navigation"
        : city
          ? "Navigation    |    Home"
          : "MAP     /     COURSE",
      33,
      51,
    );
    ctx.fillStyle = "#e8f4ff";
    ctx.fillText("GJ-18", 675, 51);
    ctx.strokeStyle = "#647381";
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 76, 766, 322);
    ctx.lineWidth = 14;
    ctx.lineJoin = "round";
    for (let row of paths) {
      ctx.beginPath();
      for (let v of row) ctx.lineTo(45 + v.x * 0.44, 89 + v.z * 0.35);
      ctx.strokeStyle = compact ? "#74b0cf" : city ? "#77bae9" : "#ab9de8";
      ctx.stroke();
    }
  });
  const monitor = sheet(dash, sx, sy, sz, w, h, nav);
  monitor.material.transparent = false;
  const pin = mesh(
    dash,
    new T.CircleGeometry(0.0055, 24),
    new T.MeshBasicMaterial({ color: 0xffb721 }),
    0,
    0,
    sz + 0.003,
  );
  box(dash, 0, -0.68, -0.319, 0.31, 0.322, 0.49, leather, 0.045);
  box(dash, 0, -0.542, -0.294, 0.28, 0.121, 0.398, city ? ivory : black, 0.036);
  box(dash, 0, -0.479, -0.32, 0.207, 0.027, 0.261, satin, 0.013);
  box(dash, 0, -0.466, -0.32, 0.193, 0.023, 0.25, piano, 0.01);
  box(dash, 0, -0.503, -0.439, 0.281, 0.121, 0.102, leather, 0.02);
  mesh(
    dash,
    new T.CylinderGeometry(0.024, 0.083, 0.086, 12),
    leather,
    0,
    -0.428,
    -0.32,
  );
  let selector = group(dash, 0, -0.448, -0.36);
  cylinder(selector, 0, 0.046, 0, 0.012, 0.085, satin).rotation.x = 0;
  box(selector, 0, 0.095, 0, 0.078, 0.05, 0.077, satin, 0.017);
  box(selector, 0, 0.11, 0, 0.079, 0.044, 0.081, leather, 0.019);
  let prev = "";
  return {
    dash,
    wheel,
    update(p) {
      const reverse = rearFeed(c, p.gear);
      monitor.material.map = reverse ? backup.texture : nav;
      monitor.scale.x = reverse ? -1 : 1;
      pin.visible = !reverse;
      pin.position.x = sx + ((45 + p.x * scale * 0.44) / 800 - 0.5) * w;
      pin.position.y = sy + (0.5 - (89 + p.z * scale * 0.35) / 420) * h;
      selector.position.z = -0.36 + 0.028 * "PRND".indexOf(p.gear);
      const blink = !!p.signal && Date.now() % 900 < 450;
      const key = [
        Math.round(p.v * 36),
        p.gear,
        p.signal,
        blink,
        p.brake,
        Math.round(revs(p) / 25),
      ].join(",");
      if (key !== prev) {
        cluster(instrument.image.getContext("2d"), p, blink);
        instrument.needsUpdate = true;
        prev = key;
      }
    },
  };
}
