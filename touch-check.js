import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const url = process.env.TEST_URL || "http://localhost:4173/";
const args = ["--enable-unsafe-swiftshader"];
const b = await chromium.launch({ channel: "chrome", args });
const errors = [];
const watch = (p) => {
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => errors.push(e.message));
  return p;
};
const speed = (p) =>
  p.innerText("#meter").then((t) => parseInt(t.replace(/\D*/, "")));
async function phone() {
  const context = await b.newContext({
    viewport: { width: 375, height: 667 },
    hasTouch: true,
    isMobile: true,
  });
  const p = watch(await context.newPage());
  await p.goto(url);
  // Pressing Start before the 3D code arrives must still work.
  await p.tap('main [data-id="cars"]');
  await p.waitForSelector("main.cars");
  for (const id of ["modes", "practice", "run0"])
    await p.tap('main [data-id="' + id + '"]');
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [667, 375],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    const out = await p.evaluate(() =>
      [...document.querySelectorAll(".drive button, .drive .wheel")]
        .filter((el) => el.offsetParent)
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.left < 0 ||
            r.top < 0 ||
            r.right > innerWidth ||
            r.bottom > innerHeight
          );
        })
        .map((el) => el.textContent || el.className),
    );
    assert.deepEqual(out, [], "off screen at " + width);
  }
  await p.setViewportSize({ width: 375, height: 667 });
  assert.match(await p.innerText("#guide"), /Press Go/);
  const box = async (s) => {
    const r = await p.locator(s).boundingBox();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2 };
  };
  const go = await box("[data-pedal=w]"),
    wheel = await box(".wheel"),
    touch = await context.newCDPSession(p);
  const send = (type, touchPoints) =>
    touch.send("Input.dispatchTouchEvent", { type, touchPoints });
  const pedal = { x: go.x, y: go.y, id: 1 };
  const grip = (deg) => ({
    x: wheel.x + Math.cos((deg * Math.PI) / 180) * wheel.r * 0.8,
    y: wheel.y + Math.sin((deg * Math.PI) / 180) * wheel.r * 0.8,
    id: 2,
  });
  await send("touchStart", [pedal]);
  await p.waitForFunction(() =>
    /[2-9] km/.test(document.querySelector("#meter").textContent),
  );
  await send("touchStart", [pedal, grip(-90)]);
  await send("touchMove", [pedal, grip(-60)]);
  await p.waitForFunction(() =>
    /rotate\((29|3[01])/.test(
      document.querySelector(".wheel svg").style.transform,
    ),
  );
  await send("touchMove", [pedal, grip(-90)]);
  await send("touchEnd", []);
  assert.match(await p.getAttribute(".wheel svg", "style"), /rotate\(0deg\)/);
  await p.tap("[data-hold]");
  await p.waitForSelector("[data-hold][aria-pressed=true]");
  await p.waitForFunction(() =>
    /^0 km/.test(document.querySelector("#meter").textContent),
  );
  await p.tap("[data-gear=R]");
  await p.waitForSelector("[data-gear=R][aria-pressed=true]");
  // The phone's Back button pauses and the handbrake stays on.
  await p.goBack();
  await p.waitForSelector("main.pause");
  await p.tap("main [data-id=drive]");
  await p.waitForSelector("[data-hold][aria-pressed=true]");
  await p.tap("[data-id=pause]");
  await p.tap("main .brand");
  await p.waitForSelector("body[data-page=home] #info");
  await context.close();
}
async function desktop() {
  const p = watch(await b.newPage());
  await p.goto(url + "#hill-start");
  await p.waitForSelector("main.drive");
  const key = (type, init) =>
    p.evaluate(
      ([type, init]) => window.dispatchEvent(new KeyboardEvent(type, init)),
      [type, init],
    );
  // Cmd+S must not leave the brake on, and a Gujarati layout must drive.
  await key("keydown", { key: "s", code: "KeyS", metaKey: true });
  await key("keydown", { key: "ૌ", code: "KeyW" });
  await p.waitForFunction(() =>
    /[1-9]\d* km/.test(document.querySelector("#meter").textContent),
  );
  await key("keyup", { key: "ૌ", code: "KeyW" });
  assert((await speed(p)) >= 0);
  await p.close();
}
async function fallback() {
  const old = await chromium.launch({
    channel: "chrome",
    args: [
      "--disable-gpu",
      "--disable-software-rasterizer",
      "--disable-3d-apis",
    ],
  });
  try {
    const p = watch(await old.newPage());
    await p.goto(url);
    await p.waitForSelector("#status:not([hidden])");
    assert.match(await p.innerText("#status"), /WebGL 2/);
    assert.match(await p.innerText("#info"), /Reverse S/);
  } finally {
    await old.close();
  }
}
try {
  await Promise.all([phone(), desktop(), fallback()]);
  assert.deepEqual(errors, []);
  console.log(
    "Touch driving, Back button, keyboard layouts and no-WebGL page passed",
  );
} finally {
  await b.close();
}
