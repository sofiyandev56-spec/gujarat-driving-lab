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
