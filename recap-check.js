import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import { mkdtemp, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 1280, height: 800 },
    acceptDownloads: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(45000);
  await p.goto(process.env.TEST_URL || "http://localhost:4173/");
  let click = (id) => p.click('[data-id="' + id + '"]');
  for (let id of ["cars", "modes", "exam", "seat"]) await click(id);
  await p.locator("[name=height]").press("ArrowRight");
  await click("closeSeat");
  await click("seat");
  assert.equal(await p.locator("[name=height]").inputValue(), "1");
  await click("defaultSeat");
  await click("closeSeat");
  await p.keyboard.press("m");
  await p.waitForSelector("[data-large=false]");
  await p.keyboard.press("m");
  await p.waitForSelector("[data-large=true]");
  await p.keyboard.down("d");
  await p.keyboard.down("w");
  await p.waitForSelector(".why");
  await p.keyboard.up("w");
  await p.keyboard.up("d");
  await p.click(".why summary");
  assert.match(await p.innerText(".why"), /right/);
  await click("recap");
  await p.click("#jump");
  await p.waitForSelector('#play:text("Replay")');
  await p.screenshot({ path: "/private/tmp/drive-recap.jpg" });
  await p.click("#play");
  await p.waitForSelector('#play:text("Pause")');
  await p.click("#rate");
  const saved = p.waitForEvent("download");
  await p.click("#save");
  const dir = await mkdtemp(join(tmpdir(), "driveclip-"));
  const path = join(dir, "recap.webm");
  await (await saved).saveAs(path);
  assert((await stat(path)).size > 5000);
  await p.evaluate(() => {
    document.body.appendChild(
      Object.assign(document.createElement("input"), {
        type: "file",
        id: "clip",
        hidden: true,
      }),
    );
  });
  await p.setInputFiles("#clip", path);
  const width = await p.evaluate(
    () =>
      new Promise((resolve) => {
        const video = document.createElement("video");
        video.onloadeddata = () => resolve(video.videoWidth);
        video.onerror = () => resolve(0);
        video.src = URL.createObjectURL(
          document.querySelector("#clip").files[0],
        );
      }),
  );
  assert.equal(width, 960);
  await p.click("#leave");
  await click("retry");
  await p.waitForSelector("[data-view=seat]");
  assert.deepEqual(errors, []);
  console.log(
    "Seat, mirrors, kerb contact, replay, 960px WebM decode and retry passed",
  );
} finally {
  await b.close();
}
