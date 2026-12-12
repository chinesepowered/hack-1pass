// Demo-only controls: reset the workshop, switch a CAPTCHA on, simulate the owner changing a
// password in 1Password, and the stand-in page for a 1Password one-time share link.

import express from "express";
import type { SecretSanta } from "../service.js";
import { escapeHtml } from "../util.js";
import type { DemoSites } from "./sites.js";
import type { DemoVault } from "./vault.js";

export function scenarioRouter(o: { santa: SecretSanta; vault: DemoVault; sites: DemoSites; reset: () => void }): express.Router {
  const r = express.Router();

  r.post("/api/demo/reset", (_req, res) => {
    o.reset();
    res.json({ ok: true });
  });

  r.post("/api/demo/captcha", (req, res) => {
    const site = req.body?.site === "elfmart" ? "elfmart" : "snowpost";
    const on = Boolean(req.body?.on);
    o.sites.captcha[site] = on;
    res.json({ site, on });
  });

  r.post("/api/demo/rotate", async (req, res) => {
    const sleigh = o.santa.getSleigh(String(req.body?.sleighId ?? ""));
    o.vault.rotate(sleigh.login.title);
    o.santa.activity("1Password", "🔐", `${o.santa.state.owner.name} changed the ${sleigh.name} password in 1Password`, "onepassword");
    await o.santa.syncCatalog();
    res.json({ ok: true });
  });

  const sharePage = (body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Spare key · Secret Santa</title>
<link rel="icon" href="/assets/img/capy-face.svg"><link rel="stylesheet" href="/assets/css/theme.css"></head><body class="share-page"><main class="share-card snowcap">
<img class="capy-bob" src="/assets/img/capy-claus.svg" alt="Capy Claus" style="width:96px;float:right;margin:-6px -6px 0 8px">
<div class="share-badge">🗝️ One-time spare key</div>${body}
<p class="fineprint">Demo stand-in. In live mode this page is a real 1Password share link: it opens once, only for the
email it was shared with, and expires after an hour.</p></main></body></html>`;

  r.get("/demo/share/:id", (req, res) => {
    const st = o.vault.shareStatus(String(req.params.id));
    if (!st.exists) return res.status(404).send(sharePage(`<h1>Link not found</h1>`));
    if (st.opened) return res.status(410).send(sharePage(`<h1>Already opened</h1><p>This spare key worked once and is now gone.</p>`));
    if (st.expired) return res.status(410).send(sharePage(`<h1>Expired</h1><p>This spare key expired.</p>`));
    res.send(
      sharePage(`<h1>Someone shared a login with you</h1>
      <p>It was shared with <strong>${escapeHtml(st.maskedEmail)}</strong>. Confirm your email to open it. It opens <strong>once</strong>.</p>
      <form method="post"><label for="email">Your email</label><input id="email" name="email" type="email" required autocomplete="email">
      <button type="submit">Open spare key</button></form>`),
    );
  });

  r.post("/demo/share/:id", (req, res) => {
    const out = o.vault.openShare(String(req.params.id), String(req.body?.email ?? ""));
    if (!out.ok) return res.status(403).send(sharePage(`<h1>Can't open this</h1><p>${escapeHtml(out.reason)}</p>`));
    res.send(
      sharePage(`<h1>${escapeHtml(out.title)}</h1>
      <dl class="share-fields"><dt>Website</dt><dd>${escapeHtml(out.url)}</dd>
      <dt>Username</dt><dd><code>${escapeHtml(out.username)}</code></dd>
      <dt>Password</dt><dd><code>${escapeHtml(out.password)}</code></dd></dl>
      <p class="warn">This link is now used up. The owner has been asked to change this password afterwards.</p>`),
    );
  });

  return r;
}
