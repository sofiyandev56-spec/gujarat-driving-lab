import test from "node:test";
import assert from "node:assert/strict";
import { wording } from "./src/touch.js";
import { cars, spawn, move } from "./src/physics.js";
import { start, tick, shift, sections, guidance } from "./src/session.js";
import { instruction } from "./src/examiner.js";
import { explain } from "./src/recap.js";
const keys = /\b(Space|W|A|S(?! junction|\.| in| backwards)|F)\b(?! \/)/;
test("touch directions never mention a keyboard key", () => {
  for (const practice of [true, false])
    for (let i = 0; i < sections.length; i++)
      for (let j = 0; j < sections[i][2].length; j++)
        for (const gear of "DR") {
          const r = start(cars[0], practice, i);
          r.entry = false;
          r.i = i;
          r.j = j;
          shift(r, gear);
          for (const text of [guidance(r), instruction(r).text])
            assert.doesNotMatch(
              wording(text).replace(/reverse S|the S\b/g, ""),
              keys,
              text,
            );
        }
  const r = start(cars[0], true);
  for (let i = 0; i < 360; i++) tick(r, {});
  assert.doesNotMatch(wording(explain(r).tip), keys);
});
test("partial wheel input steers less than full lock, in both directions", () => {
  const settle = (turn) => {
    const p = spawn(cars[0]);
    for (let i = 0; i < 240; i++) move(p, { turn });
    return p.s;
  };
  assert(settle(0.4) > 0 && settle(0.4) < settle(1));
  assert(Math.abs(settle(-1) + settle(1)) < 1e-9);
});
