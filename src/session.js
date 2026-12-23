import { move, spawn, dt } from "./physics.js";
import { height, margin, scale } from "./course.js";
export const rules = { angle: 10, rollback: 0.3, stop: 0.6, proximity: 0.32 };
export const sections = [
  [
    "Hill start",
    [1150, 126, -1.57],
    [
      [1050, 126],
      [982, 126, "hill"],
      [600, 126],
      [315, 126],
    ],
  ],
  [
    "Parallel parking",
    [105, 227, Math.PI],
    [
      [105, 347],
      [105, 459],
      [186, 375, "park"],
      [105, 508],
    ],
  ],
  [
    "English 8",
    [166, 574, 2.13],
    [
      [325, 618],
      [490, 565],
      [469, 414],
      [445, 290],
      [568, 224],
      [668, 310],
      [553, 397],
      [354, 428],
      [277, 520],
      [353, 625],
      [581, 690],
    ],
  ],
  [
    "Reverse S",
    [727, 692, 1.57],
    [
      [879, 690],
      [989, 720, "shift"],
      [910, 675, "reverse"],
      [885, 564, "reverse"],
      [948, 423, "reverse"],
      [917, 319, "reverse"],
      [799, 259, "reverse"],
      [1010, 315],
      [1190, 417],
      [1223, 726],
    ],
  ],
];
export function start(c, practice, index = 0) {
  let [x, z, a] = practice ? sections[index][1] : [1495, 737, 0];
  const p = spawn(c, x / scale, z / scale, a);
  return {
    p,
    frames: [{ ...p, time: 0, rollback: 0 }],
    steps: 0,
    practice,
    i: index,
    j: 0,
    time: 0,
    events: [],
    completed: [],
    rollback: 0,
    hold: 0,
    parking: null,
    entry: !practice,
    edge: 2,
  };
}
export function log(r, type, severity = "info", result = "Recorded") {
  r.events.push({
    type,
    time: r.time,
    x: r.p.x,
    z: r.p.z,
    section: r.entry ? "Entry straight" : sections[r.i][0],
    severity,
    result,
  });
}
function capture(r) {
  const frame = { ...r.p, time: r.time, rollback: r.rollback };
  if (r.frames.at(-1).time === r.time) r.frames[r.frames.length - 1] = frame;
  else r.frames.push(frame);
}
export function fail(r, msg, reason = "ended") {
  capture(r);
  r.reason = reason;
  if (reason === "boundary") {
    r.contact = {};
    margin(r.p, r.contact);
  }
  log(r, msg, "error", "Fail");
  r.done = "FAIL";
}
// The stripe is on the road, so a driver naturally stops with the bumper at it.
// Accept that as well as a stop with the rear axle over the marker.
export function atHillStop(r) {
  const { x, z, a, c } = r.p,
    [X, Z] = target(r),
    nose = c.l - c.rear;
  return (
    Math.hypot(X - x * scale, Z - z * scale) < 37 ||
    Math.hypot(
      X - (x + Math.sin(a) * nose) * scale,
      Z - (z - Math.cos(a) * nose) * scale,
    ) < 24
  );
}
export function target(r) {
  return r.entry ? [1495, 280] : sections[r.i][2][r.j];
}
export function shift(r, gear) {
  if (Math.abs(r.p.v) > 0.12) {
    r.warning = "Brake to a stop before shifting";
    r.until = r.time + 2;
    return;
  }
  r.p.gear = gear;
  r.p.v = 0;
  r.p.pedal = 0;
  log(r, "Gear " + gear);
}
export function tick(r, k, sens) {
  if (r.done) return;
  r.steps++;
  let p = r.p,
    { a, x, z, c } = p;
  if (!r.time) log(r, "Start");
  r.time += dt;
  let grade =
    (height(x + Math.sin(a) * c.b, z - Math.cos(a) * c.b) - height(x, z)) / c.b;
  p.brake = k.s || k.space;
  move(p, k, grade, sens);
  r.edge = margin(p);
  if (r.edge < 0) {
    log(r, "Boundary crossing", "error", "Outside");
    return fail(r, "Kerb collision • turn earlier or reduce speed", "boundary");
  }
  if (r.i === 0 && grade > 0.03 && p.v < 0) {
    r.rollback -= p.v * dt;
    if (r.rollback > rules.rollback)
      return fail(
        r,
        "Rollback • hold Space while applying throttle, then release",
        "rollback",
      );
  }
  if (r.steps % 4 === 0) capture(r);
  let [X, Z, action] = target(r),
    dx = X - scale * p.x,
    dz = Z - scale * p.z;
  // Rolling back to a missed stop would fail as rollback, so end the run here.
  if (action === "hill" && dx * Math.sin(p.a) - dz * Math.cos(p.a) < -45)
    return fail(r, "Hill stop missed", "missed");
  let near = action === "hill" ? atHillStop(r) : Math.hypot(dx, dz) < 54;
  let stopped = Math.abs(p.v) < 0.05;
  if (action === "park") {
    let angle = (Math.acos(Math.min(1, -Math.cos(p.a))) * 180) / Math.PI;
    let center = p.z * scale - Math.cos(p.a) * (c.l / 2 - c.rear) * scale;
    r.parking = { angle, offset: Math.abs(dx / scale) };
    if (p.gear === "R" && p.v < 0 && Math.abs(dx) < 45) r.reversed = true;
    near =
      r.reversed &&
      Math.abs(dx) < 16 &&
      Math.abs(center - 357) < 18 &&
      angle < rules.angle &&
      stopped;
  } else if (action === "hill") near = near && stopped && grade > 0.05;
  else if (action === "shift") near = near && p.gear === "R";
  else if (action === "reverse") near = near && p.gear === "R" && p.v < 0;
  else near = near && p.gear === "D" && p.v > 0;
  r.hold = near ? r.hold + dt : 0;
  if (
    !near ||
    r.hold < (action === "hill" || action === "park" ? rules.stop : 0)
  )
    return;
  log(r, action || "Gate " + (r.j + 1), "info", "Pass");
  r.hold = 0;
  if (r.entry) {
    r.entry = false;
    return;
  }
  if (++r.j === sections[r.i][2].length) {
    r.completed.push(sections[r.i][0]);
    r.j = 0;
    if (r.practice || r.i === 3) {
      r.done = "PASS";
      log(r, "Finish", "info", "Pass");
    } else r.i++;
  }
}
export function guidance(r) {
  let [X, Z, t] = target(r),
    p = r.p;
  let side =
    ((X - p.x * scale) * Math.cos(p.a) + (Z - p.z * scale) * Math.sin(p.a)) /
    scale;
  if (r.until > r.time) return r.warning;
  if (r.edge < rules.proximity)
    return "Brake • check clearance in overhead view";
  if (t === "hill")
    return "Stop at the yellow stripe • hold Space, build throttle, release";
  if (r.i === 1 && r.j === 3 && p.x > 9)
    return "Leave room ahead • ease back, then steer right to exit";
  if (t === "park" && r.parking?.offset < 1.25)
    return (
      "Straighten to 0° • current angle " +
      r.parking.angle.toFixed(1) +
      "° · offset " +
      r.parking.offset.toFixed(2) +
      " m"
    );
  if (t === "park")
    return "Signal left • reverse into the bay, straighten and stop within 10°";
  if (t === "shift") return "Stop on the lower spur and select R";
  if (t === "reverse" && p.gear !== "R") return "Stop and press R to reverse";
  if (t === "reverse")
    return (
      "Reverse • " +
      (Math.abs(side) < 0.6
        ? "straighten wheels"
        : "guide rear " +
          (side > 0 ? "right" : "left") +
          " with " +
          (side > 0 ? "D" : "A"))
    );
  if (p.gear !== "D") return "Stop and press F for Drive";
  return [
    "Follow the arrows uphill",
    "Pass the bay before reversing",
    "Cross the centre and follow the upper loop",
    "Follow the exit lane",
  ][r.i];
}
