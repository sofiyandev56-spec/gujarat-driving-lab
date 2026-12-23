import test from "node:test";
import assert from "node:assert/strict";
import { cars } from "./src/physics.js";
import { start, sections, shift, target } from "./src/session.js";
import { instruction } from "./src/examiner.js";
test("sequential, distinct examiner cues at every checkpoint", () => {
  const r = start(cars[0], false);
  assert.equal(instruction(r).number, 1);
  const cues = new Set([instruction(r).text]);
  r.entry = false;
  let number = 1;
  sections.forEach((section, i) =>
    section[2].forEach((gate, j) => {
      r.i = i;
      r.j = j;
      shift(r, gate[2] === "reverse" ? "R" : "D");
      const cue = instruction(r);
      assert.equal(cue.number, ++number);
      assert(cue.text.length > 10 && cue.text.length < 120);
      cues.add(cue.text);
    }),
  );
  assert.equal(cues.size, instruction(r).total);
});
test("examiner waits for the driver to reverse and then directs the exit", () => {
  const r = start(cars[1], true, 3);
  r.j = 2;
  assert.match(instruction(r).text, /select reverse/);
  shift(r, "R");
  assert.match(instruction(r).text, /junction/);
  r.j = 7;
  assert.match(instruction(r).text, /Drive/);
  shift(r, "D");
  assert.match(instruction(r).text, /exit/);
});
