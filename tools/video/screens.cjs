// Regenerates the README screenshots from the real app in demo mode (`pnpm demo` on :8787).
//   node tools/video/screens.cjs
// Writes docs/screenshots/{hero,workshop,video-poster}.jpg and {elf-portal,elf-spare-key,spare-key-run}.png.

const { chromium } = require("playwright");
const path = require("node:path");
const { buildCards } = require("./record.cjs");

const BASE = process.env.BASE || "http://localhost:8787";
const OUT = path.join(__dirname, "../../docs/screenshots");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = (p, body, cookie) =>
  fetch(BASE + p, {
    method: body ? "POST" : "GET",
    headers: { ...(body ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });

async function elfCookie(name) {
  const res = await fetch(`${BASE}/elf?as=${name}`, { redirect: "manual" });
  return (res.headers.getSetCookie?.() ?? [res.headers.get("set-cookie")]).map((c) => c.split(";")[0]).join("; ");
}
async function ask(name, sleighId, actionId, params) {
  const r = await api("/api/elf/runs", { sleighId, actionId, params }, await elfCookie(name));
  return r.json();
}
async function waitFor(id, statuses) {
  for (let i = 0; i < 120; i++) {
    const run = (await (await api("/api/workshop/state")).json()).runs.find((r) => r.id === id);
    if (run && statuses.includes(run.status)) return run;
    await sleep(150);
  }
  throw new Error(`run ${id} never reached ${statuses}`);
}

(async () => {
  const browser = await chromium.launch();
  await api("/api/demo/reset", {});
  await api("/api/demo/captcha", { site: "snowpost", on: false });

  // a delivered post, then an order waiting for Mrs. Claus
  const post = await ask("dasher", "snowpost", "post_update", { text: "Gingerbread drop this Saturday at 10am! First 50 boxes get a free candy cane." });
  await waitFor(post.id, ["done"]);
  await ask("comet", "elfmart", "place_order", { product: "flour", quantity: "40" });

  // the stage, as in the video: the elf's phone next to the owner's dashboard
  const stage = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await stage.goto(`${BASE}/stage?video=1`, { waitUntil: "networkidle" });
  await stage.evaluate(() => window.stage.elf("comet"));
  await sleep(2200);
  await stage.screenshot({ path: path.join(OUT, "hero.jpg"), type: "jpeg", quality: 88 });
  const cards = await buildCards();
  await stage.evaluate((h) => window.stage.card(h), cards.title);
  await sleep(1200);
  await stage.screenshot({ path: path.join(OUT, "video-poster.jpg"), type: "jpeg", quality: 88 });
  await stage.close();

  // the owner dashboard
  const ws = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await ws.goto(`${BASE}/workshop`, { waitUntil: "networkidle" });
  await sleep(900);
  await ws.screenshot({ path: path.join(OUT, "workshop.jpg"), type: "jpeg", quality: 84 });

  // the elf portal on a phone
  const phone = await browser.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2 });
  await phone.goto(`${BASE}/elf?as=dasher`, { waitUntil: "networkidle" });
  await sleep(900);
  await phone.screenshot({ path: path.join(OUT, "elf-portal.png") });

  // a CAPTCHA stops Santa; Mrs. Claus hands Dasher a one-time spare key
  await api("/api/demo/captcha", { site: "snowpost", on: true });
  const stuck = await ask("dasher", "snowpost", "post_update", { text: "Last call for Christmas Eve pre-orders: tonight at 8pm!" });
  await waitFor(stuck.id, ["needs_human"]);
  await api(`/api/workshop/runs/${stuck.id}/spare-key`, {});
  await api("/api/demo/captcha", { site: "snowpost", on: false });
  await sleep(800);
  await phone.reload({ waitUntil: "networkidle" });
  await sleep(900);
  await phone.locator(".spare").first().scrollIntoViewIfNeeded();
  await phone.evaluate(() => window.scrollBy(0, -140));
  await sleep(300);
  await phone.screenshot({ path: path.join(OUT, "elf-spare-key.png") });
  await ws.reload({ waitUntil: "networkidle" });
  await sleep(900);
  await ws.locator(`[data-run="${stuck.id}"]`).screenshot({ path: path.join(OUT, "spare-key-run.png") });

  await browser.close();
  console.log("screenshots written to docs/screenshots");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
