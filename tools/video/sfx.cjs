// Renders the video's sound-effects track with the app's own synth (public/js/sound.js):
// every cue in out/timeline.json (sleigh bells, chimes, sparkles...) placed at its exact time.
//   node tools/video/sfx.cjs        (expects the app on http://localhost:8787)

const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const BASE = process.env.BASE || "http://localhost:8787";
const OUT = path.join(__dirname, "out");

(async () => {
  const timeline = JSON.parse(fs.readFileSync(path.join(OUT, "timeline.json"), "utf8"));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`${BASE}/healthz`);
  const b64 = await page.evaluate(
    async ({ events, total }) => {
      const { SFX, renderWav } = await import("/assets/js/sound.js");
      const bytes = await renderWav(
        total,
        (c, dest) => {
          const g = c.createGain();
          g.gain.value = 0.9;
          g.connect(dest);
          for (const e of events) SFX[e.sfx]?.(c, g, e.t + 0.02);
        },
        { channels: 1 },
      );
      let s = "";
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(s);
    },
    { events: timeline.events ?? [], total: timeline.total + 1 },
  );
  fs.writeFileSync(path.join(OUT, "sfx-track.wav"), Buffer.from(b64, "base64"));
  console.log(`sfx track: ${(timeline.events ?? []).length} cues, ${(timeline.total + 1).toFixed(1)}s`);
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
