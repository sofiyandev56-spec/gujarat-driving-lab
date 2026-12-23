import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, cars, move, wheel } from "./src/physics.js";
for (let c of cars)
  test(c.name, () => {
    let p = spawn(c);
    for (let i = 0; i < 120; i++) move(p, { w: true, d: true });
    assert(p.v > 1 && p.x > 0 && p.z < 0 && wheel(p, 1) > wheel(p, -1));
    for (let i = 0; i < 120; i++) move(p, { s: true });
    assert.equal(p.v, 0);
    p.gear = "R";
    move(p, { w: true });
    assert(p.v < 0);
    p.s = c.max;
    assert(
      Math.abs(Math.hypot(c.b, c.b / Math.tan(p.s) + c.track / 2) - c.radius) <
        1e-6,
    );
    assert(c.rear > 0);
  });
import { margin, height } from "./src/course.js";
test("footprint and hill", () => {
  let p = spawn(cars[0], 1495 / 15, 49);
  assert(margin(p) > 1);
  p.x += 2;
  assert(margin(p) < 0);
  assert(height(60, 8) > height(61, 8));
  move(p, {}, 0.1);
  assert(p.v < 0);
});
import { start, tick, shift, sections } from "./src/session.js";
test("all starts clear, scoring and reset", () => {
  for (let c of cars)
    for (let i = 0; i < 4; i++) assert(margin(start(c, true, i).p) > 0);
  let r = start(cars[0], true, 3);
  r.p.x = 0;
  tick(r, {});
  assert.equal(r.done, "FAIL");
  r = start(cars[0], true, 3);
  assert(!r.done);
  r.j = sections[3][2].length - 1;
  Object.assign(r.p, { x: 1223 / 15, z: 47, a: Math.PI, v: 1 });
  shift(r, "R");
  assert.equal(r.p.gear, "D");
  tick(r, {});
  assert.equal(r.done, "PASS");
});
test("hill and parking holds", () => {
  for (let i of [0, 1]) {
    let r = start(cars[0], true, i);
    r.j = i + 1;
    r.reversed = true;
    Object.assign(r.p, { x: (i ? 186 : 982) / 15, z: (i ? 339 : 126) / 15 });
    for (let j = 0; j < 80; j++) tick(r, { s: true });
    assert.equal(r.j, i + 2);
  }
});
test("stationary car cannot skip reverse parking", () => {
  let r = start(cars[0], true, 1);
  r.j = 2;
  Object.assign(r.p, { x: 186 / 15, z: 339 / 15 });
  for (let i = 0; i < 120; i++) tick(r, { s: true });
  assert.equal(r.j, 2);
});
test("uncontrolled rollback fails an incline", () => {
  let r = start(cars[0], true);
  for (let i = 0; i < 240; i++) tick(r, {});
  assert.equal(r.done, "FAIL");
  assert(r.rollback > 0.3);
});
test("stopping with the bumper at the stripe passes the hill stop", () => {
  for (const c of cars) {
    const r = start(c, true);
    r.j = 1;
    r.p.x = 984 / 15 + c.l - c.rear;
    for (let i = 0; i < 80; i++) tick(r, { s: true });
    assert.equal(r.j, 2, c.name);
  }
});
test("driving past the hill stop ends the run instead of trapping it", () => {
  const r = start(cars[0], true);
  for (let i = 0; i < 6000 && !r.done; i++) tick(r, { w: Math.abs(r.p.v) < 2 });
  assert.equal(r.done, "FAIL");
  assert.equal(r.reason, "missed");
});
