import { instruction } from "./src/examiner.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { paths } from "./src/course.js";
import { cars } from "./src/physics.js";
import { tick, start, shift } from "./src/session.js";
for (let c of cars)
  test("Full route " + c.name, () => {
    let r = start(c, false),
      p = r.p;
    const seen = new Set();
    function drive(line, rev = false) {
      shift(r, rev ? "R" : "D");
      let i = 0;
      for (let step = 0; step < 30000 && !r.done; step++) {
        const cue = instruction(r);
        seen.add(cue.number);
        let d = ({ x, z }) => Math.hypot(x - p.x * 15, z - p.z * 15);
        while (i < line.length - 1 && d(line[i]) < 29) i++;
        let { x, z } = line[i],
          off = (x - p.x * 15) * Math.cos(p.a) + (z - p.z * 15) * Math.sin(p.a);
        let s = Math.atan((2 * c.b * 15 * off) / d(line[i]) ** 2);
        let remaining = d(line.at(-1));
        let stop = i === line.length - 1 && remaining < 5;
        let speed = stop ? 0 : 1.32;
        tick(
          r,
          {
            w: Math.abs(p.v) < speed,
            s: stop || Math.abs(p.v) > speed + 0.22,
            d: p.s < s - 0.003,
            a: p.s > s + 0.003,
          },
          1.5,
        );
        if (stop && p.v === 0) {
          for (let j = 0; j < 100; j++) tick(r, { s: true });
          break;
        }
      }
    }
    let [a, b, d] = paths;
    let range = (line, x, z) =>
      line.reduce(
        (i, p, j) =>
          Math.hypot(p.x - x, p.z - z) <
          Math.hypot(line[i].x - x, line[i].z - z)
            ? j
            : i,
        0,
      );
    let cut = (x, z) => range(a, x, z);
    drive(a.slice(3, cut(982, 126) + 1));
    drive([
      ...a.slice(cut(982, 126), cut(105, 306)),
      { x: 106, z: 330 },
      { x: 109, z: 385 },
      { x: 109, z: 440 },
      { x: 109, z: 442 },
    ]);
    let park = [
      [109, 442],
      [113, 420],
      [128, 398],
      [156, 376],
      [172, 354],
      [174, 323],
    ].map(([x, z]) => ({ x, z }));
    drive(park, true);
    drive([{ x: 174, z: 314 }], true);
    drive(
      [
        [174, 323],
        [152, 357],
        [119, 393],
        [107, 431],
        [104, 460],
      ].map(([x, z]) => ({ x, z })),
    );
    drive(a.slice(cut(105, 460), cut(993, 724) + 1));
    drive(
      [
        { x: 970, z: 710 },
        { x: 937, z: 687 },
        ...b.slice(4, range(b, 793, 260)),
      ],
      true,
    );
    drive(d.slice(10));
    assert.equal(r.done, "PASS");
    assert.equal(r.completed.length, 4);
    assert.equal(seen.size, instruction(r).total);
  });
