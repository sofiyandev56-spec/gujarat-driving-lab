import { resolve } from "node:path";
import { defineConfig } from "vite";
import { paths } from "./src/course.js";

// The public address. Change it here if the site moves to its own domain.
const site = "https://gujarat-driving-lab.vercel.app";
const pages = ["/", "/guide/", "/gu/"];

const line = (row) =>
  row
    .filter((_, i) => i % 5 === 0 || i === row.length - 1)
    .map((p) => Math.round(p.x) + "," + Math.round(p.z))
    .join(" ");
const stop = (n, x, y) =>
  `<g transform="translate(${x} ${y})"><circle r="50" fill="#ffca32"/><text y="21" fill="#081426" font-size="60" font-weight="700" text-anchor="middle">${n}</text></g>`;
// Drawn from the same course data that the simulator drives on.
const track =
  `<svg class="track" viewBox="20 20 1580 870" role="img" aria-label="Map of the practice track. From the start, drive up the slope (1), pass the parking bay (2), go around the figure eight (3), then reverse through the S (4) to the exit."><g fill="none" stroke="#9fb0c2" stroke-width="70" stroke-linejoin="round" stroke-linecap="round">` +
  paths.map((row) => `<polyline points="${line(row)}"/>`).join("") +
  `</g><rect x="105" y="297" width="117" height="120" fill="#9fb0c2"/><path d="M1185 126H420" stroke="#e2eaf2" stroke-width="70"/>` +
  stop(1, 982, 126) +
  stop(2, 172, 357) +
  stop(3, 470, 405) +
  stop(4, 915, 480) +
  `<g fill="#d8e1ea" font-size="48"><text x="1495" y="872" text-anchor="middle">Start</text><text x="1223" y="872" text-anchor="middle">Exit</text></g></svg>`;
const trackGu = track
  .replace(
    /aria-label="[^"]*"/,
    'aria-label="પ્રેક્ટિસ ટ્રેકનો નકશો: ઢાળ (1), પાર્કિંગ (2), અંગ્રેજી 8 (3) અને રિવર્સ S (4)."',
  )
  .replace(">Start<", ">શરૂ<")
  .replace(">Exit<", ">અંત<");

export default defineConfig({
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: [
        resolve("index.html"),
        resolve("guide/index.html"),
        resolve("gu/index.html"),
      ],
    },
  },
  plugins: [
    {
      name: "site",
      transformIndexHtml: {
        order: "pre",
        handler: (html) =>
          html
            .replaceAll("__SITE__", site)
            .replaceAll("<!--track-->", track)
            .replaceAll("<!--track-gu-->", trackGu),
      },
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "robots.txt",
          source: `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`,
        });
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source:
            '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
            pages.map((p) => `  <url><loc>${site}${p}</loc></url>\n`).join("") +
            "</urlset>\n",
        });
      },
    },
  ],
});
