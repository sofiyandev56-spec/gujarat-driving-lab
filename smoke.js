import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  let p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() =>
    document.addEventListener(
      "playing",
      (e) => {
        if (e.target instanceof HTMLAudioElement) window.honked = true;
      },
      true,
    ),
  );
  p.setDefaultTimeout(15000);
  await p.goto(process.env.TEST_URL || "http://localhost:5173/");
  let click = (id) => p.click('[data-id="' + id + '"]');
  let snap = async (name) => {
    await p.waitForTimeout(500);
    await p.screenshot({ path: name + ".jpg", quality: 86 });
  };
  await snap("home");
  for (let id of ["cars", "car1", "modes", "practice", "run0"]) await click(id);
  await p.keyboard.press("h");
  await p.waitForFunction(() => window.honked);
  await p.keyboard.down("w");
  await p.waitForTimeout(1300);
  await p.keyboard.up("w");
  assert.match(await p.innerText("#meter"), /[1-9][0-9]* km/);
  await snap("road");
  await p.keyboard.press("c");
  await snap("seat");
  assert.match(await p.innerText("nav"), /Overhead/);
  await p.keyboard.press("Escape");
  await click("finish");
  assert.match(await p.innerText("section"), /FAIL/);
  await click("retry");
  await click("pause");
  await click("home");
  await click("cars");
  await click("modes");
  await click("exam");
  await snap("entry");
  for (let id of ["car0", "car2"]) {
    await click("pause");
    await click("home");
    await click("cars");
    await click(id);
    await snap("/private/tmp/" + id);
    await click("modes");
    await click("practice");
    await click("run1");
    if ((await p.innerText("nav")).includes("Cockpit"))
      await p.keyboard.press("c");
    await snap("/private/tmp/" + id + "cab");
  }
  assert.deepEqual(errors, []);
  console.log("Chrome checks passed including horn and three cabins");
} finally {
  await b.close();
}
