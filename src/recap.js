import { rules, sections } from "./session.js";
export function explain(r) {
  const when =
    (r.entry ? "Entry straight" : sections[r.i][0]) +
    " · " +
    r.time.toFixed(2) +
    " s";
  let title, detail, tip;
  if (r.reason === "boundary") {
    title = "Track boundary crossed";
    detail =
      "The " +
      r.contact.part +
      " of your car crossed the kerb at " +
      (Math.abs(r.p.v) * 3.6).toFixed(1) +
      " km/h. The red circle marks that point at the end of the replay.";
    tip =
      r.p.gear === "R"
        ? "Reverse more slowly. Watch rear clearance and the opposite front corner as the nose swings out."
        : r.contact.part.includes("centre")
          ? "Slow down and turn before reaching the end of the lane."
          : "Approach more slowly and leave more room on the " +
            (r.contact.part.includes("left") ? "left" : "right") +
            ". Check the mirrors as you turn.";
  } else if (r.reason === "rollback") {
    title = "Hill-start rollback";
    detail =
      "Total backward travel uphill reached " +
      (100 * r.rollback).toFixed(1) +
      " cm. The practice limit is " +
      (100 * rules.rollback).toFixed(0) +
      " cm.";
    tip =
      "Hold Space while stopped. Select Drive with F, build throttle with W, then release Space.";
  } else if (r.reason === "missed") {
    title = "Hill stop missed";
    detail =
      "You drove past the yellow stripe on the slope without coming to a complete stop.";
    tip =
      "Slow down as the slope begins. Stop with your front bumper at the stripe, hold still, then move off without rolling back.";
  } else {
    title = "Attempt ended early";
    detail =
      "You ended the session before completing all the required manoeuvres.";
    tip = "Resume from the pause menu next time to continue your run.";
  }
  return { when, title, detail, tip };
}
// Capture is evenly spaced except for the last sample, which falls on the failing tick.
export function poseAt(frames, t) {
  if (t <= 0) return { ...frames[0] };
  if (t >= frames.at(-1).time) return { ...frames.at(-1) };
  let lo = 0,
    hi = frames.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].time <= t) lo = mid;
    else hi = mid;
  }
  const a = frames[lo],
    b = frames[hi],
    mix = (t - a.time) / (b.time - a.time);
  const pose = { ...a, time: t };
  for (const k of ["x", "z", "v", "a", "s", "pitch", "rot", "rollback"])
    pose[k] = a[k] + mix * (b[k] - a[k]);
  return pose;
}

// Replay runs entirely on the recorded poses. No calls back into driving physics.
export function openRecap(root, r, render, exit) {
  const { title, when } = explain(r),
    end = r.time,
    start = Math.max(0, end - 12);
  let t = start,
    playing = true,
    rate = 1,
    recording,
    hold = 0;
  const canvas = document.querySelector("canvas");
  const canSave =
    window.MediaRecorder &&
    canvas.captureStream &&
    MediaRecorder.isTypeSupported("video/webm");
  root.className = "recap";
  root.innerHTML = `<header><div><strong>${title}</strong><p>${when}</p></div><button id="leave">Back to result</button></header>
 <div class="telemetry"></div>
 <div class="transport">
 <input type="range" aria-label="Replay time" min="0" max="${end}" step="0.001" value="${start}"/>
 <div><button id="play">Pause</button><button id="rate">1×</button>
 <output></output><button id="jump">Show failure</button>
 ${canSave ? '<button id="save">Save last ' + Math.min(12, end).toFixed(1) + " s · WebM</button>" : ""}</div></div>`;
  const el = (id) => root.querySelector(id),
    slider = el("input");
  function toggle() {
    if (recording) return;
    if (t >= end) {
      t = start;
      playing = true;
    } else playing = !playing;
  }
  slider.oninput = () => {
    playing = false;
    t = +slider.value;
  };
  el("#play").onclick = toggle;
  el("#rate").onclick = () => {
    rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : 1;
    el("#rate").textContent = rate + "×";
  };
  el("#jump").onclick = () => {
    t = end;
    playing = false;
  };
  function leave() {
    if (recording) {
      recording.abort = true;
      stop();
    }
    exit();
  }
  el("#leave").onclick = leave;
  function stop() {
    if (recording.rec.state !== "inactive") recording.rec.stop();
    recording.stream.getTracks().forEach((track) => track.stop());
    recording = null;
    for (const button of root.querySelectorAll("input,button"))
      button.disabled = false;
  }
  function record() {
    const video = document.createElement("canvas");
    video.width = 960;
    video.height = 540;
    const ctx = video.getContext("2d");
    const stream = video.captureStream(30);
    const rec = new MediaRecorder(stream, {
      mimeType: "video/webm",
      videoBitsPerSecond: 3800000,
    });
    const job = { rec, ctx, stream, abort: false };
    const pieces = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) pieces.push(e.data);
    };
    rec.onstop = () => {
      if (job.abort || !pieces.length) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(pieces, { type: "video/webm" }));
      a.download = "DriveLab-" + r.reason + "-recap.webm";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    };
    rec.onerror = () => {
      job.abort = true;
      if (recording === job) stop();
      el("#save").textContent = "Export failed · retry";
    };
    rec.start();
    recording = job;
    t = start;
    rate = 1;
    playing = true;
    hold = 0;
    el("#rate").textContent = "1×";
    for (const b of root.querySelectorAll("input,button:not(#leave)"))
      b.disabled = true;
  }
  if (canSave)
    el("#save").onclick = () => {
      try {
        record();
      } catch {
        el("#save").textContent = "Export unavailable";
      }
    };
  function draw(delta) {
    if (playing) t = Math.min(end, t + rate * delta);
    const p = poseAt(r.frames, t),
      atEnd = t >= end;
    if (atEnd) playing = false;
    render(p, "recap", { heading: r.p.a, contact: atEnd ? r.contact : null });
    let info =
      p.gear +
      "  ·  " +
      Math.round(Math.abs(p.v) * 3.6) +
      " km/h" +
      (p.brake ? "  ·  Brake" : "") +
      (r.reason === "rollback"
        ? "  ·  " + (p.rollback * 100).toFixed(1) + " cm rollback"
        : "");
    slider.value = t;
    el(".telemetry").textContent = info;
    el("output").textContent = t.toFixed(2) + " / " + end.toFixed(2) + " s";
    el("#play").textContent = recording
      ? "Saving…"
      : atEnd
        ? "Replay"
        : playing
          ? "Pause"
          : "Play";
    if (recording) {
      const { ctx } = recording;
      const s = Math.max(960 / canvas.width, 540 / canvas.height);
      const w = canvas.width * s,
        h = canvas.height * s;
      ctx.drawImage(canvas, (960 - w) / 2, (540 - h) / 2, w, h);
      ctx.fillStyle = "#071525ee";
      ctx.fillRect(0, 0, 960, 54);
      ctx.fillStyle = "#ffcb33";
      ctx.font = "bold 20px Arial";
      ctx.fillText(title + "  ·  " + t.toFixed(2) + " s", 20, 34);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "right";
      ctx.fillText(info, 936, 34);
      ctx.textAlign = "left";
      if (atEnd) {
        hold += delta;
        if (hold > 1.4) stop();
      }
    }
  }
  return { draw, toggle, leave };
}
