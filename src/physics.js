export const dt = 1 / 120;
export function spec(
  name,
  type,
  l,
  w,
  h,
  b,
  front,
  mass,
  track,
  radius,
  response,
  acc,
  brake,
  reverse,
  mu,
  cg,
  spring,
) {
  return {
    name,
    type,
    l,
    w,
    h,
    b,
    front,
    rear: l - b - front,
    mass,
    track,
    backTrack: track - 0.01,
    radius,
    response,
    acc,
    brake,
    reverse,
    mu,
    cg,
    spring,
    max: Math.atan(b / (Math.sqrt(radius ** 2 - b ** 2) - track / 2)),
  };
}
export const cars = [
  spec(
    "Hyundai Creta",
    "SUV",
    4.33,
    1.79,
    1.635,
    2.61,
    0.87,
    1320,
    1.57,
    5.3,
    1.22,
    3,
    7,
    4,
    0.84,
    0.62,
    65,
  ),
];
export function spawn(c, x = 0, z = 0, a = 0) {
  return {
    c,
    x,
    z,
    a,
    v: 0,
    s: 0,
    pedal: 0,
    gear: "D",
    rot: 0,
    pitch: 0,
    rate: 0,
    signal: 0,
  };
}
export function wheel(p, side) {
  return Math.atan(p.c.b / (p.c.b / Math.tan(p.s) - (side * p.c.track) / 2));
}
export function move(p, k, grade = 0, sensitivity = 1) {
  let { v, c, gear } = p;
  // Touch steering supplies k.turn from -1 to 1. Keys are full lock or nothing.
  let turn = k.turn || +!!k.d - +!!k.a;
  let aim = (turn * c.max) / (1 + 0.016 * v * v);
  p.s +=
    Math.max(-1, Math.min(1, (aim - p.s) * 6)) * dt * c.response * sensitivity;
  p.pedal += (Number(!!k.w) - p.pedal) * dt * 6;
  const dir = gear === "D" ? 1 : gear === "R" ? -1 : 0;
  let force =
    dir *
      p.pedal *
      c.acc *
      (1 - Math.max(0, v * dir) / (dir < 0 ? c.reverse : 16)) -
    9.81 * grade -
    (0.42 * v * Math.abs(v)) / c.mass;
  let drag = (k.s ? c.brake : k.space ? 5 : 0) + 0.14;
  let u = v + force * dt;
  p.v = gear === "P" ? 0 : Math.sign(u) * Math.max(0, Math.abs(u) - drag * dt);
  let acc = (p.v - v) / dt;
  p.rate += dt * ((-acc * c.cg) / c.b - c.spring * p.pitch - 12 * p.rate);
  p.pitch += p.rate * dt;
  let dist = ((v + p.v) * dt) / 2,
    limit = (c.mu * 9.81) / (v * v + 0.001),
    da = dist * Math.max(-limit, Math.min(limit, Math.tan(p.s) / c.b));
  p.x += dist * Math.sin(p.a + da / 2);
  p.z -= dist * Math.cos(p.a + da / 2);
  p.a += da;
  p.rot += dist / 0.31;
}
cars.push(
  spec(
    "Honda City",
    "Sedan",
    4.583,
    1.748,
    1.489,
    2.6,
    0.9,
    1150,
    1.49,
    5.3,
    1.32,
    3.2,
    7.4,
    4.5,
    0.86,
    0.52,
    72,
  ),
  spec(
    "Hyundai Grand i10",
    "Hatchback",
    3.765,
    1.66,
    1.52,
    2.425,
    0.74,
    975,
    1.47,
    4.8,
    1.45,
    2.85,
    6.9,
    3.8,
    0.81,
    0.54,
    80,
  ),
);
