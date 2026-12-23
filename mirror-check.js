import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  let errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(25000);
  await p.goto(process.env.TEST_URL || "http://localhost:4173/");
  const click = (id) => p.click('[data-id="' + id + '"]');
  for (let i = 0; i < 3; i++) {
    for (let id of ["cars", "car" + i, "modes", "exam"]) await click(id);
    await p.waitForSelector("[data-view=seat][data-look=front]");
    for (let [width, height] of [
      [1366, 768],
      [1280, 800],
      [1024, 768],
      [1920, 1080],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve(true)),
            ),
          ),
      );
      await p.screenshot({
        path: join(tmpdir(), "mirror-" + i + "-" + width + ".jpg"),
        quality: 95,
      });
    }
    await click("pause");
    await click("home");
    console.log("Captured " + i + " at 16:9, 16:10 and 4:3");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
