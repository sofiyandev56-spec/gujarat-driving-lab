// Instrument artwork is drawn into an emissive surface mounted inside each binnacle.
// Scale marks stay fixed. Needle angles come from the interpolated vehicle pose.
const tau = Math.PI * 2;
export function revs(p) {
  const speed = Math.abs(p.v) * 3.6;
  // A visual tachometer estimate, since the low-speed drivetrain models axle force.
  const ratio = p.gear === "R" ? 111 : speed < 21 ? 94 : speed < 38 ? 61 : 45;
  return Math.min(
    6500,
    790 +
      speed * ratio +
      p.pedal * (p.gear === "N" || p.gear === "P" ? 5100 : 970),
  );
}
export function cluster(ctx, p, blink) {
  const suv = p.c.type === "SUV",
    city = p.c.type === "Sedan",
    small = !city && !suv;
  const speed = Math.abs(p.v) * 3.6,
    rpm = revs(p) / 1000;
  const light = "#eff5ff",
    ice = "#72c7ff",
    red = "#ff513b",
    black = "#060910";
  function text(value, x, y, size, color = light, weight = 500) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = weight + " " + size + "px Arial";
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }
  function line(points, color, width = 3) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let [x, y] of points) ctx.lineTo(x, y);
    ctx.stroke();
  }
  function disc(x, y, r, fill, stroke, width = 2) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  function dial(x, y, r, max, step, val, label) {
    ctx.save();
    ctx.translate(x, y);
    let grad = ctx.createLinearGradient(0, -r, 0, r);
    grad.addColorStop(0, suv ? "#fcfdff" : "#252936");
    grad.addColorStop(0.58, suv ? "#c3ccd8" : "#080a10");
    grad.addColorStop(1, suv ? "#919fb5" : "#12141a");
    disc(0, 0, r + 4, "#11131e", "#697280", 4);
    disc(0, 0, r, grad, suv ? "#ffffff" : small ? "#b6cedf" : "#939ca5", 4);
    let ink = suv ? "#0b1624" : light;
    let start = 0.78 * Math.PI,
      span = 1.44 * Math.PI;
    if (small) {
      ctx.shadowColor = "#0061ff";
      ctx.shadowBlur = 14;
      disc(0, 0, r * 0.69, "#090e1b", "#1682ff", 10);
      ctx.shadowBlur = 0;
    }
    if (suv) disc(0, 0, r * 0.62, "#090e1b16", "#eff7ff", 3);
    else if (city) {
      ctx.beginPath();
      ctx.arc(0, 0, r - 10, start, span + start);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#9be3ff";
      ctx.stroke();
    }
    for (let i = 0; i <= (max / step) * 5; i++) {
      let a = start + (span * i * step) / (max * 5),
        u = Math.cos(a),
        v = Math.sin(a);
      let major = i % 5 === 0,
        inner = r * (major ? 0.856 : 0.919);
      let color = max < 10 && i >= 32 ? red : ink;
      line(
        [
          [u * inner, v * inner],
          [u * (r - 5), v * (r - 5)],
        ],
        color,
        major ? 4 : 1.6,
      );
      if (major)
        text(
          String((i * step) / 5),
          r * 0.758 * u,
          r * 0.758 * v,
          r * (max < 10 ? 0.168 : 0.145),
          color,
          600,
        );
    }
    text(label, 0, r * 0.39, r * 0.123, ink);
    let angle = start + span * Math.min(1, val / max);
    ctx.rotate(angle);
    ctx.fillStyle = suv ? "#1b1d22" : red;
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, -6);
    ctx.lineTo(r * 0.95, 0);
    ctx.lineTo(-r * 0.18, 6);
    ctx.fill();
    line(
      [
        [0, -2],
        [r * 0.92, 0],
      ],
      suv ? "#707987" : "#ffd5ae",
      2,
    );
    ctx.rotate(-angle);
    disc(0, 0, r * 0.113, "#121823", "#737a84", 3);
    ctx.restore();
  }
  ctx.fillStyle = black;
  ctx.fillRect(0, 0, 1200, 500);
  const digital = Math.round(speed);
  if (suv) {
    dial(226, 240, 191, 240, 20, speed, "km/h");
    dial(974, 240, 191, 8, 1, rpm, "x1000 rpm");
    text(p.gear, 470, 115, 69);
    text(digital, 602, 138, 87, light, 600);
    text("km/h", 602, 196, 27);
    line(
      [
        [442, 234],
        [764, 234],
      ],
      "#627088",
    );
    line(
      [
        [475, 425],
        [563, 255],
      ],
      "#758399",
      5,
    );
    line(
      [
        [722, 425],
        [637, 255],
      ],
      "#758399",
      5,
    );
    ctx.fillStyle = "#d0deea";
    ctx.beginPath();
    ctx.roundRect(542, 320, 116, 60, 11);
    ctx.fill();
    ctx.fillStyle = "#293347";
    ctx.fillRect(557, 325, 86, 26);
    ctx.fillStyle = red;
    ctx.fillRect(547, 354, 105, 6);
    line(
      [
        [374, 449],
        [820, 449],
      ],
      "#72b9ff",
      6,
    );
  } else if (city) {
    dial(292, 252, 222, 8, 1, rpm, "x1000 rpm");
    dial(908, 252, 222, 220, 20, speed, "km/h");
    text(p.gear, 600, 112, 67);
    text(digital, 600, 205, 101, light, 600);
    text("km/h", 600, 278, 27);
    line(
      [
        [538, 389],
        [667, 389],
      ],
      ice,
      4,
    );
  } else {
    dial(227, 274, 167, 8, 1, rpm, "x1000 rpm");
    dial(600, 246, 230, 200, 20, speed, "km/h");
    disc(977, 274, 163, "#0c101b", "#afbac7", 5);
    for (let [y, a, b] of [
      [241, "C", "H"],
      [374, "E", "F"],
    ]) {
      for (let i = 0; i < 13; i++) {
        const th = Math.PI * (1.18 + (i * 0.64) / 12);
        line(
          [
            [977 + 99 * Math.cos(th), y + 99 * Math.sin(th)],
            [977 + 115 * Math.cos(th), y + 115 * Math.sin(th)],
          ],
          i === 12 ? red : light,
          4,
        );
      }
      text(a, 865, y - 27, 24);
      text(b, 1088, y - 27, 24);
      line(
        [
          [977, y - 4],
          [977, y - 98],
        ],
        red,
        5,
      );
      disc(977, y - 4, 11, "#a8b7ce");
    }
    ctx.fillStyle = "#235b95";
    ctx.fillRect(465, 280, 270, 82);
    text(p.gear + "   " + digital + " km/h", 600, 321, 45, light, 600);
  }
  if (p.signal && blink)
    text(
      p.signal > 0 ? "➜" : "◀",
      600 + p.signal * (small ? 291 : 128),
      43,
      54,
      "#4cff9c",
      700,
    );
  if (p.brake) text("(!)", small ? 910 : 730, small ? 52 : 401, 36, red, 700);
}
