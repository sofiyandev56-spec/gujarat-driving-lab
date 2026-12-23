import { instruction } from "./examiner.js";
import { openRecap, explain } from "./recap.js";
import { initialCamera, viewControl, rearFeed } from "./vision.js";
import { isTouch, wording, padMarkup, mountPad } from "./touch.js";
import clip from "./horn.wav";
const horn = new Audio(clip);
document.body.append(horn);
horn.preload = "none";
import { cars, dt } from "./physics.js";
import {
  start,
  tick,
  sections,
  shift,
  log,
  fail,
  target,
  guidance,
} from "./session.js";
import { render, resize, goal } from "./view.js";
import { paths } from "./course.js";
const main = document.querySelector("main");
// The home screen is written once, in index.html, so it shows before any script.
const homeView = main.innerHTML;
const touch = isTouch();
const say = touch ? wording : (text) => text;
// Storage throws when the visitor blocks site data. Records are optional.
const store = {
  get(name) {
    try {
      return localStorage[name];
    } catch {}
  },
  set(name, value) {
    try {
      localStorage[name] = value;
    } catch {}
  },
};
let recap;
let car = cars[0],
  page,
  back = "home",
  practice = true,
  index = 0,
  r,
  k = {},
  camera = "top",
  sens = 1,
  q = 1,
  prev,
  acc = 0,
  dirty = true,
  hold = false,
  syncPad;
// A latched handbrake survives pauses. Every other control starts released.
const rest = () => ({ space: hold });
const icon = (d) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' +
  d +
  "</svg>";
const logo = icon(
  '<circle cx="12" cy="12" r="10"/><path d="M2 11Q12 7 22 11M3 12Q10 12 11 22M21 12Q14 12 13 22"/><circle cx="12" cy="13" r="1"/>',
);
const book = icon(
  '<path d="M2 4Q8 3 12 6Q16 3 22 4V20Q16 19 12 21Q8 19 2 20ZM12 6V21"/>',
);
const settings = icon(
  '<path d="M3 6H7M11 6H21M3 17H13M17 17H21"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="17" r="2"/>',
);
const arrow = icon('<path d="M3 12H21M14 5L21 12L14 19"/>');
const btn = (id, label, cls = "") =>
  '<button data-id="' + id + '" class="' + cls + '">' + label + "</button>";
const header =
  "<header>" +
  btn("home", logo + "Drive<span>Lab</span>", "brand") +
  "<nav>" +
  btn("help", book + "<span>Controls</span>") +
  btn("settings", settings + "<span>Settings</span>") +
  "</nav></header>";
const time = (n) =>
  String(Math.floor(n / 60)).padStart(2, 0) +
  ":" +
  String(Math.floor(n % 60)).padStart(2, 0);
const map =
  '<svg class="map" viewBox="0 0 1600 870">' +
  paths
    .map(
      (row) =>
        '<polyline fill="none" stroke="#b4c0ce" stroke-width="60" stroke-linejoin="round" points="' +
        row.map((p) => p.x + "," + p.z).join(" ") +
        '"/>',
    )
    .join("") +
  '<circle id="goal" r="52" fill="#ffc52a"/><circle id="pin" r="43" stroke="white" stroke-width="14" fill="#1872fc"/></svg>';
const key = (i) => "drive:" + car.name + i;
const gaze = viewControl(main);
const seatKey = () => "drivelab.seat." + car.name;
let seat = {},
  adjusting = false,
  large = true;
const controls = [
  ["height", "Seat height", -4, 5, "cm"],
  ["travel", "Move forward", -6, 6, "cm"],
  ["angle", "Look down", -5, 7, "°"],
];
function readSeat() {
  let saved;
  try {
    saved = JSON.parse(store.get(seatKey()) || "{}");
  } catch {}
  seat = {};
  for (let [id, , min, max] of controls)
    seat[id] = Math.max(min, Math.min(max, Number(saved?.[id]) || 0));
}
function adjust() {
  k = rest();
  gaze.reset();
  adjusting = true;
  main.dataset.adjust = "true";
  const panel = document.createElement("section");
  panel.className = "seatPanel";
  panel.innerHTML =
    "<strong>Driving position</strong><p>" +
    car.name +
    " · Paused</p>" +
    controls
      .map(
        ([id, name, min, max, unit]) =>
          "<label>" +
          name +
          "<output>" +
          seat[id] +
          " " +
          unit +
          '</output><input type="range" name="' +
          id +
          '" min="' +
          min +
          '" max="' +
          max +
          '" value="' +
          seat[id] +
          '"></label>',
      )
      .join("") +
    "<div>" +
    btn("defaultSeat", "Reset") +
    btn("closeSeat", "Done", "selected") +
    "</div>";
  panel.oninput = (e) => {
    let { name, valueAsNumber } = e.target;
    seat[name] = valueAsNumber;
    e.target.previousElementSibling.textContent =
      valueAsNumber + " " + controls.find((row) => row[0] === name)[4];
  };
  main.append(panel);
}
function closeSeat() {
  store.set(seatKey(), JSON.stringify(seat));
  main.querySelector(".seatPanel")?.remove();
  adjusting = false;
  delete main.dataset.adjust;
  k = rest();
  acc = 0;
}
const cameraLabel = () =>
  (touch ? "" : "C · ") + (camera === "top" ? "Cockpit" : "Overhead");
// One history entry covers the whole session, so Back leaves the drive and not
// the site.
function remember(name) {
  const inside = history.state?.app;
  if (name === "home" ? inside : !inside)
    name === "home" ? history.back() : history.pushState({ app: true }, "");
}
window.onpopstate = (e) => {
  if (e.state?.app || page === "home") return;
  if (recap) recap.leave();
  else screen(page === "drive" ? "pause" : "home");
};
function screen(name) {
  if (adjusting) closeSeat();
  gaze.reset();
  delete main.dataset.view;
  delete main.dataset.reverse;
  page = name;
  document.body.dataset.page = name;
  remember(name);
  k = rest();
  dirty = true;
  acc = 0;
  goal(null);
  let title = "",
    body = "",
    footer = "",
    parent = "home";
  if (name === "home") {
    main.className = "home";
    if (main.innerHTML !== homeView) main.innerHTML = homeView;
    return;
  }
  if (name === "drive") {
    prev = { ...r.p };
    main.className = practice ? "drive" : "drive exam";
    main.innerHTML =
      '<aside><div class="examLabel"></div><div><strong>' +
      sections[r.i][0] +
      '</strong> · <span id="timer"></span></div><div id="guide" role="status" aria-live="polite"></div></aside><nav>' +
      btn("seat", "Seat") +
      btn("camera", cameraLabel()) +
      btn("pause", touch ? "Pause" : "Ⅱ &nbsp; Esc") +
      '</nav><div id="meter"></div>' +
      map +
      '<div class="keys">W / S &nbsp; Pedals　 A / D &nbsp; Steer　 R / F &nbsp; Reverse / Drive　 Space &nbsp; Hold</div><div class="lookhelp">Drag to look　 Z / X　Sides　 B　Rear　 M　Mirrors</div>' +
      (touch
        ? padMarkup +
          '<div class="turn">Turn your phone sideways for a wider view</div>'
        : "");
    if (touch)
      syncPad = mountPad(main, {
        set: (name, value) => (k[name] = value),
        press,
        toggleHold: () => (k.space = hold = !hold),
      });
    return;
  }
  if (name === "cars") {
    title = "Select vehicle";
    body = cars
      .map((c, i) =>
        btn(
          "car" + i,
          "<strong>" +
            c.name +
            "</strong><br>" +
            ["2024 SX(O)", "2023 ZX CVT", "2017 Sportz AT"][i] +
            " · " +
            c.type +
            " · Automatic · " +
            c.l +
            " × " +
            c.w +
            " m · " +
            c.radius +
            " m turn",
          c === car ? "selected" : "",
        ),
      )
      .join("");
    footer = btn("modes", "Continue" + arrow, "primary");
  }
  if (name === "modes") {
    parent = "cars";
    title = "Choose mode";
    body =
      btn(
        "practice",
        "<strong>Practice</strong><br>Train one manoeuvre with live coaching",
      ) +
      btn(
        "exam",
        "<strong>Exam</strong><br>Complete the entire course in order",
      ) +
      "<p>Training criteria only. Results are unofficial.</p>";
  }
  if (name === "practice") {
    parent = "modes";
    title = "Practice";
    body = sections
      .map(([n], i) =>
        btn(
          "run" + i,
          "<strong>0" +
            (i + 1) +
            "　" +
            n +
            "</strong><br>" +
            (store.get(key(i))
              ? "Best pass　" + time(+store.get(key(i)))
              : "No recorded pass"),
        ),
      )
      .join("");
  }
  if (name === "pause") {
    parent = "drive";
    title = "Paused";
    body =
      btn("drive", "Resume") +
      btn("retry", "Restart") +
      btn("finish", "End and assess") +
      btn("home", "Leave session");
  }
  if (name === "help") {
    parent = back;
    title = "Controls";
    body =
      "<p>In Exam, follow the examiner’s directions. The counter advances as you reach each checkpoint. The gold marker is the target and the blue dot is your car. Stop uphill, reverse into the bay, drive the eight and back through the S before exiting.</p>" +
      (touch
        ? "<p>Drag the wheel to steer. It straightens when you let go.<br>Hold Go or Brake.<br>Tap P, R, N or D once you have stopped.<br>Tap Handbrake to set it and again to release it.<br>Drag the view to look around in the cockpit.</p><p>Turn your phone sideways for the cockpit view.</p>"
        : "<p>W / ↑　Accelerate　 S / ↓　Brake<br>A / D or ← / →　Steer<br>P / R / N / F　Park / Reverse / Neutral / Drive<br>Space　Hold handbrake<br>Q / E　Toggle left / right indicator<br>H　Horn　 C　Camera　 Esc　Pause<br>M toggles enlarged mirrors. Seat adjusts height, reach and view angle. Hold Z / X for left / right, B for rear or drag to look around. Release to face forward.</p>") +
      "<p>Exams start in the cockpit. R activates the Creta and City reversing display. Use the mirrors and rear glass in the Grand i10.</p><p>Stop to shift. Touching the kerb, missing the hill stop or rolling back over 30 cm ends the run.</p><p><a href='/guide/'>Read the full RTO test track guide</a></p>";
  }
  if (name === "settings") {
    parent = back;
    title = "Settings";
    body =
      "<p>Steering response</p>" +
      [0.65, 1, 1.5]
        .map((n) => btn("sens" + n, n + "×", sens === n ? "selected" : ""))
        .join("") +
      "<p>Graphics</p>" +
      [0.75, 1, 2]
        .map((n, i) =>
          btn(
            "qual" + n,
            ["Economy", "Standard", "High"][i],
            q === n ? "selected" : "",
          ),
        )
        .join("");
  }
  if (name === "results") {
    parent = practice ? "practice" : "modes";
    title = r.done + " · " + time(r.time);
    let hit = Number(r.edge < 0);
    body =
      "<p>" +
      car.name +
      " · Unofficial training result<br>Passed　" +
      (r.completed.join(", ") || "None") +
      "<br>Failed　" +
      (r.done === "FAIL"
        ? r.entry
          ? "Entry straight"
          : sections[r.i][0]
        : "None") +
      "<br>Kerb contacts　" +
      hit +
      "　Crossings　" +
      hit +
      "<br>Rollback　" +
      r.rollback.toFixed(2) +
      " m　Parking　" +
      (r.parking
        ? r.parking.angle.toFixed(1) +
          "° / " +
          r.parking.offset.toFixed(2) +
          " m"
        : "—") +
      "</p><strong>" +
      (r.done === "FAIL" ? explain(r).title : r.events.at(-1).type) +
      "</strong><details><summary>Event log</summary>" +
      r.events
        .map(
          (e) =>
            "<p>" +
            e.time.toFixed(2) +
            "s · " +
            e.section +
            " · " +
            e.type +
            " · " +
            e.severity +
            " · " +
            e.result +
            " (" +
            e.x.toFixed(1) +
            ", " +
            e.z.toFixed(1) +
            ")</p>",
        )
        .join("") +
      "</details>";
    if (r.done === "FAIL") {
      const why = explain(r);
      body =
        '<details class="why"><summary>Why did I fail?</summary><strong>' +
        why.title +
        "</strong><p>" +
        why.when +
        "<br>" +
        why.detail +
        "</p><p>" +
        say(why.tip) +
        "</p></details>" +
        (r.time > 0
          ? btn("recap", "▶　Watch top-view recap", "watch")
          : "<p>No driving recorded.</p>") +
        body;
    }
    footer = btn("retry", "Try again" + arrow, "primary");
  }
  main.className = name;
  main.innerHTML =
    header +
    "<section>" +
    btn(parent, "←　Back", "back") +
    "<h2>" +
    title +
    "</h2>" +
    body +
    footer +
    "</section>";
}
function run() {
  hold = false;
  readSeat();
  camera = initialCamera(practice, camera);
  r = start(car, practice, index);
  screen("drive");
}
document.onclick = (e) => {
  let id = e.target.closest("button")?.dataset.id;
  if (!id) return;
  if (id === "recap") {
    page = document.body.dataset.page = "recap";
    goal(null);
    recap = openRecap(main, r, render, () => {
      recap = null;
      screen("results");
    });
    return;
  }
  if (["help", "settings"].includes(id) && !["help", "settings"].includes(page))
    back = page;
  if (id === "seat") {
    if (adjusting) closeSeat();
    else adjust();
    return;
  }
  if (id === "closeSeat") return closeSeat();
  if (id === "defaultSeat") {
    seat = { height: 0, travel: 0, angle: 0 };
    closeSeat();
    adjust();
    return;
  }
  if (id === "camera") {
    camera = camera === "top" ? "seat" : "top";
    return screen("drive");
  }
  if (/^car\d/.test(id)) {
    car = cars[+id[3]];
    return screen("cars");
  }
  if (id.startsWith("sens")) {
    sens = +id.slice(4);
    return screen("settings");
  }
  if (id.startsWith("qual")) {
    q = +id.slice(4);
    resize(q);
    return screen("settings");
  }
  if (id === "finish") {
    fail(r, "Session ended early");
    return screen("results");
  }
  if (id === "retry") return run();
  if (id.startsWith("run") || id === "exam") {
    practice = id !== "exam";
    index = practice ? +id[3] : 0;
    return run();
  }
  screen(id);
};
function input(e) {
  let b =
    {
      ArrowUp: "w",
      ArrowDown: "s",
      ArrowLeft: "a",
      ArrowRight: "d",
      " ": "space",
    }[e.key] ||
    // Gujarati, Hindi and other layouts send their own letters, so fall back to
    // the position of the key.
    (/^[a-z]$/i.test(e.key) || !/^Key[A-Z]$/.test(e.code)
      ? e.key
      : e.code[3]
    ).toLowerCase();
  // macOS never reports the release of a key pressed with Cmd.
  if (e.key === "Meta") k = rest();
  if (e.type === "keydown" && (e.metaKey || e.ctrlKey || e.altKey)) return;
  if (recap) {
    if (e.type === "keydown" && !e.repeat) {
      if (b === "escape") recap.leave();
      if (b === "space") {
        e.preventDefault();
        recap.toggle();
      }
    }
    return;
  }
  if (adjusting) {
    if (b === "escape" && e.type === "keydown") closeSeat();
    return;
  }
  if (page === "pause" && e.type === "keydown" && b === "escape" && !e.repeat)
    return screen("drive");
  if (page !== "drive") return;
  if (b === "space" || e.key.startsWith("Arrow")) e.preventDefault();
  if (e.repeat) return;
  k[b] = e.type === "keydown";
  if (k[b]) press(b);
}
function press(b) {
  if (b === "h") {
    log(r, "Horn");
    horn.currentTime = 0;
    horn.play().catch(() => {
      r.warning = "Audio unavailable";
      r.until = r.time + 2;
    });
    r.horn = r.time + 0.45;
  }
  if (b === "m") large = !large;
  if (b === "escape") screen("pause");
  if (b === "c") {
    camera = camera === "top" ? "seat" : "top";
    document.querySelector("[data-id=camera]").innerText = cameraLabel();
  }
  if (["r", "f", "n", "p"].includes(b))
    shift(r, b === "f" ? "D" : b.toUpperCase());
  if (b === "q" || b === "e") {
    let side = b === "q" ? -1 : 1;
    r.p.signal = r.p.signal === side ? 0 : side;
    log(r, "Signal " + ["left", "off", "right"][r.p.signal + 1]);
  }
}
window.onkeydown = window.onkeyup = input;
window.onblur = () => {
  if (page === "drive") screen("pause");
};
window.onresize = () => {
  resize(q);
  dirty = true;
};
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (recap) {
    recap.draw(elapsed);
    return;
  }
  if (page !== "drive") {
    if (dirty) {
      render(start(car, false).p, page === "cars" ? "preview" : "hero");
      dirty = false;
    }
    return;
  }
  if (adjusting) {
    render(r.p, "seat", { yaw: 0, pitch: 0, seat, large: false });
    return;
  }
  if (k.w || k.s || k.space) r.started = true;
  if (r.started) acc += elapsed;
  while (acc >= dt && !r.done) {
    prev = { ...r.p };
    tick(r, k, sens);
    acc -= dt;
  }
  if (r.done) {
    if (practice && r.done === "PASS")
      store.set(
        key(index),
        Math.min(r.time, +store.get(key(index)) || Infinity),
      );
    return screen("results");
  }
  let p = { ...r.p };
  for (let b of ["x", "z", "a", "s", "rot", "pitch"])
    p[b] = prev[b] + ((p[b] - prev[b]) * acc) / dt;
  let t = target(r);
  goal(t);
  if (main.dataset.view !== camera) {
    gaze.reset();
    main.dataset.view = camera;
  }
  const looking = gaze.read(k);
  main.dataset.reverse =
    camera === "seat" && rearFeed(p.c, p.gear) ? "on" : "off";
  main.dataset.look =
    Math.abs(looking.yaw) > 2.4
      ? "rear"
      : Math.abs(looking.yaw) > 0.6
        ? "side"
        : "front";
  main.dataset.large = String(large);
  render(p, camera, { ...looking, seat, large });
  let set = (sel, value) => {
    let el = document.querySelector(sel);
    if (el.textContent !== value) el.textContent = value;
  };
  const examiner = instruction(r);
  set("aside strong", practice ? sections[r.i][0] : examiner.name);
  if (!practice) {
    const label =
      "Examiner  ·  " +
      String(examiner.number).padStart(2, "0") +
      " / " +
      examiner.total;
    let el = document.querySelector(".examLabel");
    if (el.textContent !== label) {
      el.textContent = label;
      el.parentElement.animate(
        [
          { boxShadow: "0 0 0 2px #ffcb34" },
          { boxShadow: "0 0 0 2px transparent" },
        ],
        { duration: 1100 },
      );
    }
  }
  set("#timer", time(r.time));
  set(
    "#guide",
    !practice
      ? say(examiner.text)
      : !r.started
        ? say("Press W to begin • S brakes")
        : r.horn > r.time
          ? "Horn"
          : say(guidance(r)),
  );
  set(
    "#meter",
    (p.signal < 0 ? "◀  " : "") +
      Math.round(Math.abs(p.v) * 3.6) +
      " km/h　" +
      p.gear +
      (p.signal > 0 ? "  ▶" : ""),
  );
  if (touch) syncPad(p, hold);
  for (let [id, x, z] of [
    ["pin", p.x * 15, p.z * 15],
    ["goal", ...t],
  ])
    document
      .getElementById(id)
      .setAttribute("transform", "translate(" + x + " " + z + ")");
}
resize();
// The guide links straight to an exercise, for example /#reverse-s.
const direct = ["hill-start", "parallel-parking", "english-8", "reverse-s"];
index = Math.max(0, direct.indexOf(location.hash.slice(1)));
if (direct.includes(location.hash.slice(1))) {
  history.replaceState(null, "", location.pathname);
  run();
} else screen("home");
requestAnimationFrame(frame);
