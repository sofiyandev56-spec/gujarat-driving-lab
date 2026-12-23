// On-screen controls for phones and tablets. Everything reacts on pointerdown
// because browsers do not send click events for a second finger.
export const isTouch = () => matchMedia("(pointer: coarse)").matches;

// Directions are written for the keyboard. This rewrites the key names.
export function wording(text) {
  return text
    .replace("Press W to begin • S brakes", "Press Go to begin")
    .replace("Press W to begin", "Press Go to begin")
    .replace(
      "Hold Space while stopped. Select Drive with F, build throttle with W, then release Space.",
      "Set the handbrake while stopped. Select D, press Go, then release the handbrake.",
    )
    .replace(/hold Space/gi, "set the handbrake")
    .replace("(F)", "(D)")
    .replace("press R to", "tap R to")
    .replace("press F for", "tap D for")
    .replace(/ with D$/, ", steer right")
    .replace(/ with A$/, ", steer left");
}

const lock = 120;
export const padMarkup =
  '<div class="touch">' +
  '<div class="wheel" role="img" aria-label="Steering wheel. Drag to turn."><svg viewBox="0 0 100 100" fill="none" stroke="currentColor"><circle cx="50" cy="50" r="43" stroke-width="9"/><path d="M9 47H37M63 47H91M50 63V91" stroke-width="9"/><circle cx="50" cy="49" r="14" fill="currentColor" stroke="none"/><path d="M50 3V12" stroke="#ffca32" stroke-width="6"/></svg></div>' +
  '<div class="gears"><div role="group" aria-label="Gear">' +
  ["P", "R", "N", "D"]
    .map((g) => '<button data-gear="' + g + '">' + g + "</button>")
    .join("") +
  '</div><button data-signal="-1" aria-label="Left indicator">◀</button><button data-signal="1" aria-label="Right indicator">▶</button><button data-hold>Handbrake</button></div>' +
  '<div class="pedals"><button data-pedal="s">Brake</button><button data-pedal="w">Go</button></div>' +
  "</div>";

export function mountPad(root, { set, press, toggleHold }) {
  const pad = root.querySelector(".touch"),
    wheel = pad.querySelector(".wheel");
  pad.oncontextmenu = (e) => e.preventDefault();
  let grip = null;
  const bearing = (e) => {
    const box = wheel.getBoundingClientRect();
    return (
      (Math.atan2(
        e.clientY - box.top - box.height / 2,
        e.clientX - box.left - box.width / 2,
      ) *
        180) /
      Math.PI
    );
  };
  function turn(angle) {
    wheel.firstElementChild.style.transform = "rotate(" + angle + "deg)";
    set("turn", angle / lock);
  }
  pad.addEventListener("pointerdown", (e) => {
    const button = e.target.closest("button");
    if (e.target.closest(".wheel")) {
      if (grip) return;
      grip = { id: e.pointerId, last: bearing(e), angle: 0 };
      wheel.classList.add("held");
      wheel.setPointerCapture(e.pointerId);
    } else if (button?.dataset.pedal) {
      button.setPointerCapture(e.pointerId);
      button.classList.add("held");
      set(button.dataset.pedal, true);
    } else if (button?.dataset.gear) {
      press(
        button.dataset.gear === "D" ? "f" : button.dataset.gear.toLowerCase(),
      );
    } else if (button?.dataset.signal) {
      press(button.dataset.signal === "-1" ? "q" : "e");
    } else if (button) toggleHold();
  });
  wheel.addEventListener("pointermove", (e) => {
    if (grip?.id !== e.pointerId) return;
    const now = bearing(e);
    let step = now - grip.last;
    if (step > 180) step -= 360;
    if (step < -180) step += 360;
    grip.last = now;
    grip.angle = Math.max(-lock, Math.min(lock, grip.angle + step));
    turn(grip.angle);
  });
  pad.addEventListener("lostpointercapture", (e) => {
    const pedal = e.target.dataset?.pedal;
    if (pedal) {
      e.target.classList.remove("held");
      set(pedal, false);
    } else if (grip?.id === e.pointerId) {
      grip = null;
      wheel.classList.remove("held");
      turn(0);
    }
  });
  const mark = (el, on) => {
    if (el.getAttribute("aria-pressed") !== String(on))
      el.setAttribute("aria-pressed", on);
  };
  return (p, hold) => {
    for (const el of pad.querySelectorAll("[data-gear]"))
      mark(el, el.dataset.gear === p.gear);
    for (const el of pad.querySelectorAll("[data-signal]"))
      mark(el, +el.dataset.signal === p.signal);
    mark(pad.querySelector("[data-hold]"), hold);
  };
}
