// Directions use driver coordinates. Positive yaw looks to the left.
export function rearFeed(car, gear) {
  return gear === "R" && ["Hyundai Creta", "Honda City"].includes(car.name);
}
export function initialCamera(practice, current) {
  return practice ? current : "seat";
}
export function viewControl(surface) {
  let drag = null,
    yaw = 0,
    pitch = 0;
  function reset() {
    drag = null;
    yaw = pitch = 0;
  }
  surface.addEventListener("pointerdown", (e) => {
    if (
      e.button !== 0 ||
      !surface.matches('.drive[data-view="seat"]') ||
      surface.dataset.adjust ||
      e.target.closest("button, .touch")
    )
      return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, az: yaw, el: pitch };
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener("pointermove", (e) => {
    if (drag?.id === e.pointerId) {
      yaw = Math.max(
        -Math.PI,
        Math.min(Math.PI, drag.az + ((drag.x - e.clientX) * 7) / innerWidth),
      );
      pitch = Math.max(
        -0.56,
        Math.min(0.45, drag.el + ((drag.y - e.clientY) * 2) / innerHeight),
      );
    }
  });
  surface.addEventListener("lostpointercapture", reset);
  return {
    reset,
    read(keys) {
      return {
        yaw: keys.b ? Math.PI : keys.z ? 1.45 : keys.x ? -1.45 : yaw,
        pitch,
      };
    },
  };
}
// Predicted tyre tracks at distance d behind the rear axle, in vehicle local axes.
export function pathPoint(p, d, side) {
  const k = Math.tan(p.s) / p.c.b,
    theta = k * d;
  const offset = (side * p.c.backTrack) / 2;
  return [
    offset * Math.cos(theta) +
      (Math.abs(k) < 1e-6 ? 0 : (1 - Math.cos(theta)) / k),
    Math.abs(k) < 1e-6 ? d : Math.sin(theta) / k - offset * Math.sin(theta),
  ];
}

// Baselines are modelling estimates in metres. The seat sliders are offsets
// from the midpoint of each driver's adjustment range, saved by model.
const seats = {
  SUV: { up: 0.035, back: 0.077, tilt: 4 },
  Sedan: { up: 0.023, back: 0.1, tilt: 4 },
  Hatchback: { up: 0.018, back: 0.068, tilt: 4 },
};
export function driverEye(c, offset = {}) {
  const s = seats[c.type];
  return {
    right: 0.345,
    up: s.up + (offset.height || 0) * 0.01,
    back: s.back - (offset.travel || 0) * 0.01,
    down: ((s.tilt + (offset.angle || 0)) * Math.PI) / 180,
  };
}
