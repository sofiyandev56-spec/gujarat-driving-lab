import { sections, target, atHillStop } from "./session.js";
import { scale } from "./course.js";

// Rows follow the physical gates in sections. The first segment precedes the hill.
const directions = [
  [
    "Take the left bend onto the slope. Prepare to stop at the yellow stripe.",
    "Stop at the yellow stripe and hold the car still.",
    "Move off uphill without rolling back. Continue over the crest.",
    "Descend in your lane. Follow the left bend towards the parking bay.",
  ],
  [
    "Follow the bend. Approach the parking bay on your left.",
    "Pass the bay slowly. Prepare to stop just beyond it.",
    "Stop, select reverse (R) and back into the bay. Park parallel and stop.",
    "Pull out to the right and rejoin the lane.",
  ],
  [
    "Follow the left bend to the figure eight. Continue through the crossing.",
    "Enter the lower loop and follow it to the left.",
    "Continue left towards the centre of the eight.",
    "Cross the centre into the upper loop.",
    "Follow the upper loop to the right.",
    "Continue clockwise around the upper bend.",
    "Follow the bend back towards the centre.",
    "Cross the centre again, heading into the lower loop.",
    "Follow the lower loop to the left.",
    "Continue through the lower crossing towards the exit lane.",
    "Leave the eight and follow the lane towards the reverse S.",
  ],
  [
    "Stay on the lower lane. Pass the S junction and approach the short spur.",
    "Stop at the marked end of the spur. Select reverse (R).",
    "Back towards the junction and enter the S in reverse.",
    "Reverse through the first bend. Keep the car inside the kerbs.",
    "Continue reversing through the middle of the S.",
    "Follow the second bend in reverse towards the upper junction.",
    "Reverse into the marked upper spur. Prepare to stop.",
    "Take the forward lane towards the exit.",
    "Follow the right bend into the exit lane.",
    "Continue in Drive through the final marker to finish.",
  ],
];
export function instruction(r) {
  const total = 1 + sections.reduce((sum, s) => sum + s[2].length, 0);
  if (r.done)
    return {
      number: total,
      total,
      name: "Result",
      text: r.done === "PASS" ? "Course complete." : "Review your attempt.",
    };
  if (r.entry)
    return {
      number: 1,
      total,
      name: "Entry",
      text:
        r.until > r.time
          ? r.warning
          : r.p.gear !== "D"
            ? "Stop and select Drive (F) to start the course."
            : r.started
              ? "Continue straight to the first bend. The hill start is next."
              : "Press W to begin. Drive straight towards the first bend.",
    };
  const name = sections[r.i][0],
    number =
      2 + r.j + sections.slice(0, r.i).reduce((sum, s) => sum + s[2].length, 0);
  let text = directions[r.i][r.j];
  const p = r.p,
    [x, z, action] = target(r);
  const distance = Math.hypot(p.x - x / scale, p.z - z / scale);
  if (action === "park" && p.gear === "R")
    text =
      "Reverse into the bay. Straighten alongside the kerb and stop inside the lines.";
  if (action === "hill" && atHillStop(r))
    text = "Stop here. Hold the brake until instructed to move off.";
  if (action === "shift" && distance < 3.6)
    text = "Stop here and select reverse (R) to begin the S.";
  if (action === "reverse" && p.gear !== "R")
    text = "Stop and select reverse (R). Complete the S backwards.";
  if (!action && p.gear !== "D")
    text =
      "Come to a complete stop, then select Drive (F). " +
      (r.i === 1
        ? "Leave the bay."
        : r.i === 3
          ? "Follow the exit lane."
          : "Continue to the next marker.");
  if (r.until > r.time) text = r.warning;
  return { number, total, name, text };
}
