import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  let errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.setDefaultTimeout(15000);
  await p.goto(process.env.TEST_URL || "http://localhost:5173/");
  const click = (id) => p.click('[data-id="' + id + '"]');
  const snap = async (name) => {
    await p.waitForTimeout(400);
    await p.screenshot({
      path: "/private/tmp/drive84-" + name + ".jpg",
      quality: 90,
    });
  };
  for (let i = 0; i < 3; i++) {
    for (const b of ["cars", "car" + i, "modes", "exam"]) await click(b);
    await p.waitForSelector("[data-view=seat]");
    assert.match(await p.innerText(".examLabel"), /01.*30/);
    assert.match(await p.innerText("#guide"), /Drive straight/);
    await snap("front" + i);
    await p.keyboard.press("r");
    await p.waitForSelector("[data-reverse=" + (i === 2 ? "off" : "on") + "]");
    await p.waitForSelector('#guide:text("select Drive")');
    await snap("reverse" + i);
    if (!i) {
      for (let b of ["z", "x", "b"]) {
        await p.keyboard.down(b);
        await p.waitForSelector(
          "[data-look=" + (b === "b" ? "rear" : "side") + "]",
        );
        await snap(b);
        await p.keyboard.up(b);
      }
      await p.mouse.move(950, 350);
      await p.mouse.down();
      await p.mouse.move(620, 350);
      await p.waitForSelector("[data-look=side]");
      await p.mouse.up();
      await p.waitForSelector("[data-look=front]");
    }
    if (i === 0) {
      await p.keyboard.down("s");
      await p.keyboard.down("d");
      await snap("steer");
      await p.keyboard.up("s");
      await p.keyboard.down("w");
      await p.waitForFunction(() =>
        /^[1-9]/.test(document.querySelector("#meter").textContent),
      );
      await p.keyboard.up("w");
      await p.keyboard.up("d");
      await p.keyboard.down("s");
      await p.waitForFunction(() =>
        /^0 km/.test(document.querySelector("#meter").textContent),
      );
      await p.waitForTimeout(300);
      await p.keyboard.up("s");
    }
    await p.keyboard.press("f");
    await p.waitForSelector("[data-reverse=off]");
    await p.keyboard.press("c");
    await p.waitForSelector("[data-view=top]");
    await click("pause");
    await click("retry");
    await p.waitForSelector("[data-view=seat]");
    await click("pause");
    await click("home");
  }
  assert.deepEqual(errors, []);
  console.log("All vehicle, look, gear and restart checks passed");
} finally {
  await browser.close();
}
