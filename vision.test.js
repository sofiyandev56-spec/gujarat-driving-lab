import test from "node:test";
import assert from "node:assert/strict";
import { rearFeed, initialCamera, pathPoint } from "./src/vision.js";
import { cars, spawn } from "./src/physics.js";
test("exam ignores the previous practice camera", () => {
  for (const c of ["seat", "top"]) {
    assert.equal(initialCamera(false, c), "seat");
    assert.equal(initialCamera(true, c), c);
  }
});
test("reverse feed is exclusive to Creta and City in R", () => {
  for (const c of cars)
    for (const gear of "PRND")
      assert.equal(rearFeed(c, gear), gear === "R" && c.type !== "Hatchback");
});
test("projected tracks stay parallel at zero lock and mirror on opposite locks", () => {
  for (let c of cars) {
    let p = spawn(c);
    assert.deepEqual(pathPoint(p, 4, 1), [c.backTrack / 2, 4]);
    p.s = 0.43;
    let [x, z] = pathPoint(p, 4, 1);
    p.s = -0.43;
    assert(x > c.backTrack / 2);
    assert.deepEqual(pathPoint(p, 4, -1), [-x, z]);
  }
});
import { driverEye } from "./src/vision.js";
test("seat offsets are relative to each model and keep driver centred over steering", () => {
  for (const c of cars) {
    const eye = driverEye(c),
      raised = driverEye(c, { height: 3, travel: 2, angle: 1 });
    assert.equal(eye.right, 0.345);
    assert.equal(raised.right, eye.right);
    assert(Math.abs(raised.up - eye.up - 0.03) < 1e-9);
    assert(Math.abs(raised.back - eye.back + 0.02) < 1e-9);
    assert(raised.down > eye.down);
  }
});
import { angleAt, projectPoint } from "./src/panorama.js";
test("panorama centres the wheel and holds the horizon level", () => {
  for (const c of cars) {
    const eye = driverEye(c);
    for (let aspect of [4 / 3, 16 / 10, 16 / 9, 21 / 9]) {
      const [x, h] = projectPoint(
        0.345 - eye.right,
        -0.257 - eye.up,
        0.415 + eye.back,
        aspect,
        eye.down,
      );
      assert.equal(x, 0);
      assert(h < 0);
      for (let i = -10; i <= 10; i++) {
        const a = angleAt(i / 10);
        let [u, y] = projectPoint(
          Math.sin(a),
          0,
          Math.cos(a),
          aspect,
          eye.down,
        );
        assert(Math.abs(u - i / 10) < 1e-6);
        assert.equal(y, projectPoint(0, 0, 1, aspect, eye.down)[1]);
      }
    }
  }
});
