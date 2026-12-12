import { api, esc, ago, clock, avatar, toast, stepper, statusChip, listen, debounce, capy, stringLights, sleepsTillChristmas } from "./common.js";
import { play, soundControls } from "./sound.js";
import { decorate } from "./decor.js";

const qs = new URLSearchParams(location.search);
if (qs.has("embed")) document.body.classList.add("embed");

let state = null;
let prevStats = null;
const lastStatus = new Map(); // run id -> status, to ring the right bell on changes
const lastSpare = new Set();
const seen = new Set();
const $ = (id) => document.getElementById(id);

function ringBells(runs) {
  const first = lastStatus.size === 0;
  for (const r of runs) {
    const before = lastStatus.get(r.id);
    if (!first && before !== r.status) {
      if (r.status === "done") play("jingle");
      else if (r.status === "awaiting_approval" || r.status === "needs_human") play("chime");
      else if (r.status === "blocked" || r.status === "denied") play("nope");
    }
    if (!first && r.spareKey && !lastSpare.has(r.id)) play("sparkle");
    lastStatus.set(r.id, r.status);
    if (r.spareKey) lastSpare.add(r.id);
  }
}

async function load() {
  try {
    state = await api("/api/workshop/state");
    ringBells(state.runs);
    render();
  } catch (e) {
    if (e.status === 401) location.reload();
  }
}
const reload = debounce(load, 120);

function render() {
  renderTop();
  renderKpis();
  renderSleighs();
  renderElves();
  renderRuns();
  renderFeed();
  renderAudit();
}

function renderTop() {
  const { owner, integrations, mode } = state;
  $("org").textContent = `${owner.org} · workshop`;
  const op = integrations.onePassword;
  const pills = [`<span class="pill xmas">${esc(sleepsTillChristmas())}</span>`];
  if (mode === "demo") pills.push(`<span class="pill demo" title="Demo vault and demo bot stand in for 1Password and Grok Bot">🎬 Demo mode</span>`);
  pills.push(
    `<span class="pill op on" title="${esc(op.label)}"><span class="dot"></span>1Password · ${esc(
      op.kind === "desktop-app" ? "desktop app" : op.kind === "service-account" ? "service account" : "demo vault",
    )}</span>`,
  );
  pills.push(
    `<span class="pill ${integrations.grokBot.configured ? "on" : ""}"><span class="dot"></span>${
      mode === "demo" ? "Grok Bot · demo stand-in" : integrations.grokBot.configured ? "Grok Bot · routine linked" : "Grok Bot · not linked"
    }</span>`,
  );
  pills.push(
    `<span class="pill ${integrations.grokApi.model ? "on" : ""}"><span class="dot"></span>Screening · ${esc(
      integrations.grokApi.model ? `Grok ${integrations.grokApi.model.replace(/^grok-/, "")} + rules` : "rules",
    )}</span>`,
  );
  $("pills").innerHTML = pills.join("");
  $("who").innerHTML = `${avatar(owner.name, "#ffc857", "", "santahat")} <span>${esc(owner.name)}</span>`;
  $("demo-dock").hidden = mode !== "demo";
}

function kpi(key, label, value, sub, cls = "", deco = "") {
  const changed = prevStats && prevStats[key] !== state.stats[key];
  return `<div class="card kpi snowcap ${cls}" data-kpi="${key}"><div class="label">${label}</div>
    <div class="value"><span class="${changed ? "bump" : ""}">${value}</span></div><div class="sub">${sub}</div>${deco}</div>`;
}

function renderKpis() {
  const s = state.stats;
  const shared = s.passwordsSharedWithPeople;
  $("kpis").innerHTML = [
    kpi(
      "passwordsSharedWithPeople",
      "🔑 Passwords handed to people",
      shared,
      shared === 0 ? "Your team never sees one" : `Only as one-time spare keys`,
      `hero ${shared ? "used" : ""}`,
      `<img class="deco capy-bob" src="/assets/img/capy-claus.svg" alt="">`,
    ),
    kpi("runsDone", "🎁 Delivered by Santa", s.runsDone, `${s.runsTotal} wishes in total`),
    kpi("avgSecondsToDone", "⏱ Wish → delivered", s.avgSecondsToDone == null ? "–" : `${s.avgSecondsToDone}s`, "nobody waits on the owner"),
    kpi("pendingApprovals", "🔔 Waiting for your OK", s.pendingApprovals, "approve here or in Grok Bot", s.pendingApprovals ? "alert" : ""),
    kpi("rotationsAvoided", "🧹 Password changes avoided", s.rotationsAvoided, "removed elves never had one"),
  ].join("");
  prevStats = { ...s };
}

function renderSleighs() {
  $("sleigh-count").textContent = state.sleighs.length;
  $("sleighs").innerHTML = state.sleighs
    .map((s) => {
      const riders = s.riders.map((r) => avatar(r.name, r.color, "sm")).join("");
      const actions = s.actions.map((a) => `<span class="chip">${esc(a.label)}</span>`).join(" ");
      const rot = s.needsRotation
        ? `<div class="rotate-note">🔁 Change this password in 1Password. ${esc(s.needsRotation.reason)}
            ${state.mode === "demo" ? `<button class="btn sm gold" data-rotate="${esc(s.id)}">I changed it in 1Password</button>` : ""}</div>`
        : "";
      const vaultWarn = s.login.vaultIsPersonal ? "" : ` <span class="chip warn" title="Grok Bot signs in only with Personal/Private vault logins">move to Private vault</span>`;
      return `<div class="sleigh ${s.status === "paused" ? "paused" : ""}" data-sleigh="${esc(s.id)}">
        <div class="head"><div class="icon">${esc(s.icon)}</div>
          <div style="flex:1;min-width:0"><div class="name">${esc(s.name)}</div><div class="handle">${esc(s.handle ?? s.kind)}</div></div>
          ${s.status === "paused" ? `<span class="chip warn">Paused</span>` : `<span class="chip good">Active</span>`}
        </div>
        <div class="login"><span class="lock">🔒</span> 1Password login “${esc(s.login.title)}” · ${esc(s.login.vaultName)} vault${vaultWarn}</div>
        <div>${actions}</div>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="riders">${riders || `<span class="faint" style="font-size:12px">nobody yet</span>`}</div>
          <span class="spacer"></span>
          <button class="btn sm ghost" data-pause="${esc(s.id)}" data-paused="${s.status === "paused" ? "1" : "0"}">${s.status === "paused" ? "▶ Resume" : "⏸ Pause"}</button>
        </div>
        ${rot}
      </div>`;
    })
    .join("");
}

function accessChips(e) {
  if (e.removedAt) return `<span class="chip">Removed ${esc(ago(e.removedAt))}</span>`;
  return e.grants
    .map((g) => {
      const s = state.sleighs.find((x) => x.id === g.sleighId);
      if (!s) return "";
      const labels = g.actions.map((a) => s.actions.find((x) => x.id === a)?.label ?? a).join(", ");
      const until = g.until ? ` · until ${new Date(g.until).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "";
      return `<span class="chip">${esc(s.icon)} ${esc(labels)}${esc(until)}</span>`;
    })
    .join("");
}

function renderElves() {
  const active = state.elves.filter((e) => !e.removedAt).length;
  $("elf-count").textContent = `${active} active`;
  const ordered = [...state.elves].sort((a, b) => (a.removedAt ? 1 : 0) - (b.removedAt ? 1 : 0));
  $("elves").innerHTML = ordered
    .map(
      (e) => `<div class="elf ${e.removedAt ? "removed" : ""}" data-elf="${esc(e.id)}">
        ${avatar(e.name, e.color)}
        <div class="meta"><div class="nm">${esc(e.name)}</div><div class="role">${esc(e.role)} · ${esc(e.email)}</div>
          <div class="access">${accessChips(e)}</div></div>
        ${e.removedAt ? "" : `<div style="display:grid;gap:6px"><button class="btn sm danger" data-remove="${esc(e.id)}">Remove</button>
          <button class="btn sm ghost" data-reissue="${esc(e.id)}" title="New invite link (signs out the old one)">Invite link</button></div>`}
      </div>`,
    )
    .join("");
}

function paramsHtml(r) {
  return r.paramsDisplay
    .map((p) =>
      p.label === "Post text"
        ? `<div class="param"><span class="quote">${esc(p.value)}</span></div>`
        : `<div class="param"><span class="k">${esc(p.label)}</span>${esc(p.value)}</div>`,
    )
    .join("");
}

function runHtml(r) {
  const cls = { awaiting_approval: "awaiting", blocked: "blocked", denied: "denied", needs_human: "needs" }[r.status] ?? "";
  const scr =
    r.screening && r.screening.verdict !== "allow"
      ? `<span class="chip ${r.screening.verdict === "block" ? "bad" : "warn"}" title="${esc(r.screening.reasons.join(" "))}">🛡 ${esc(
          r.screening.engine.includes("grok") ? "Grok + rules" : "rules",
        )}: ${r.screening.verdict}</span>`
      : "";
  let body = paramsHtml(r);
  if (r.status === "awaiting_approval") {
    body += `<div class="ask"><span class="why">⚠️ ${esc(r.approval.reason ?? "Needs your approval.")}</span>
      <button class="btn go" data-approve="${esc(r.id)}">Approve</button><button class="btn ghost" data-decline="${esc(r.id)}">Decline</button></div>`;
  }
  if ((r.status === "blocked" || r.status === "denied" || r.status === "cancelled") && r.denialReason) {
    body += `<div class="reason">⛔ ${esc(r.denialReason)}</div>`;
  }
  if (r.status === "in_progress" && r.progress.length) {
    body += `<div class="latest">🎅 ${esc(r.progress[r.progress.length - 1].step)}</div>`;
  }
  if (r.result) {
    const link = r.result.evidenceUrl ? `<a href="${esc(r.result.evidenceUrl)}" target="_blank" rel="noopener">View ↗</a>` : "";
    body += `<div class="result">${r.status === "done" ? "🎁" : r.status === "needs_human" ? "🙋" : "⚠️"} <span>${esc(r.result.summary)}</span> ${link}
      ${r.seconds != null ? `<span class="faint">· ${r.seconds}s</span>` : ""}</div>`;
  }
  if (r.status === "needs_human" && !r.spareKey) {
    body += `<div class="ask"><span class="why">Santa can't finish this one alone.</span>
      <button class="btn gold" data-spare="${esc(r.id)}">🗝️ Give ${esc(r.elf.name)} a one-time spare key</button></div>`;
  }
  if (r.spareKey) {
    body += `<div class="result"><span class="chip op">🗝️ 1Password spare key → ${esc(r.spareKey.recipient)} · opens once · gone at ${esc(clock(r.spareKey.expiresAt))}</span></div>`;
  }
  return `<article class="run ${cls} st-${esc(r.status)}" data-run="${esc(r.id)}">
    <div class="top">${avatar(r.elf.name, r.elf.color, "sm")}
      <div class="title">${esc(r.elf.name)}<span class="arrow">→</span>${esc(r.action.label)} <span class="faint">on</span> ${esc(r.sleigh.icon)} ${esc(r.sleigh.name)}</div>
      ${scr} ${statusChip(r.status)} <span class="when">${esc(r.id)} · ${esc(ago(r.createdAt))}</span></div>
    ${stepper(r)}${body}</article>`;
}

function renderRuns() {
  const runs = state.runs;
  $("run-count").textContent = runs.length;
  const pending = runs.filter((r) => r.status === "awaiting_approval");
  const rest = runs.filter((r) => r.status !== "awaiting_approval").slice(0, 14);
  $("runs").innerHTML = runs.length ? [...pending, ...rest].map(runHtml).join("") : `<div class="empty">${capy()}No deliveries yet. When an elf makes a wish, it lands here.</div>`;
}

function renderFeed() {
  const items = [...state.activity].reverse().slice(0, 60);
  const first = seen.size === 0;
  $("feed").innerHTML = items
    .map((a) => {
      const fresh = !first && !seen.has(a.id);
      const icon = /^Santa \(|^Capy/.test(a.actor) ? capy() : esc(a.icon);
      return `<div class="act ${esc(a.tone)} ${fresh ? "new" : ""}"><span class="i">${icon}</span>
        <div><span class="who">${esc(a.actor)}<span class="t">${esc(clock(a.at))}</span></span>${esc(a.text)}</div></div>`;
    })
    .join("");
  for (const a of items) seen.add(a.id);
}

function renderAudit() {
  const v = state.audit.verification;
  $("audit-head").innerHTML = v.ok
    ? `<span class="audit-ok">✓ Checked twice</span><span class="muted">${v.checked} entries · every hash and every link verified · head <code>${esc(v.headHash.slice(0, 10))}</code></span>`
    : `<span class="audit-bad">✗ Tampered</span><span class="muted">chain breaks at entry ${v.brokenAt}</span>`;
  $("audit").innerHTML = state.audit.recent
    .map(
      (e) => `<div class="row" title="${esc(e.detail)}"><span class="seq">#${e.seq}</span><span class="faint">${esc(clock(e.at))}</span>
        <span class="what"><strong>${esc(e.actor)}</strong> · ${esc(e.action)}${e.runId ? ` · ${esc(e.runId)}` : ""} <span class="faint">${esc(e.detail)}</span></span>
        <span class="hash">${esc(e.hash.slice(0, 8))}</span></div>`,
    )
    .join("");
}

// ── modals ──
function modal(html) {
  const back = document.createElement("div");
  back.className = "modal-back";
  back.innerHTML = `<div class="card modal">${html}</div>`;
  back.addEventListener("click", (e) => {
    if (e.target === back) back.remove();
  });
  document.body.appendChild(back);
  return back;
}

function confirmRemove(elf) {
  const m = modal(`<h2>Remove ${esc(elf.name)}?</h2>
    <p class="muted">Their access ends right now and any waiting runs are cancelled.</p>
    <p>🔑 Passwords to change: <strong>none</strong>. ${esc(elf.name)} never had one.</p>
    <div class="row"><button class="btn ghost" data-x>Keep</button><button class="btn danger" data-ok>Remove ${esc(elf.name)}</button></div>`);
  m.querySelector("[data-x]").onclick = () => m.remove();
  m.querySelector("[data-ok]").onclick = async () => {
    m.remove();
    try {
      await api(`/api/workshop/elves/${encodeURIComponent(elf.id)}/remove`, { body: {} });
      toast(`${elf.name} is off the sleigh. Nothing to rotate.`);
    } catch (e) {
      toast(e.message, "bad");
    }
  };
}

function inviteModal() {
  const picks = state.sleighs
    .flatMap((s) => s.actions.map((a) => `<label><input type="checkbox" value="${esc(s.id)}:${esc(a.id)}"> ${esc(s.icon)} ${esc(s.name)}: ${esc(a.label)}</label>`))
    .join("");
  const m = modal(`<h2>Invite an elf</h2><p class="muted">They get an invite link, never a password.</p>
    <form id="inv"><label>Name</label><input type="text" name="name" required>
    <label>Email</label><input type="email" name="email" required>
    <label>Role</label><input type="text" name="role" placeholder="Weekend volunteer">
    <label>What can they ask Santa to do?</label><div class="grant-pick">${picks}</div>
    <label>Access ends (optional)</label><input type="date" name="until">
    <div class="row"><button type="button" class="btn ghost" data-x>Cancel</button><button class="btn primary">Create invite</button></div></form>`);
  m.querySelector("[data-x]").onclick = () => m.remove();
  m.querySelector("#inv").onsubmit = async (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    const bySleigh = {};
    m.querySelectorAll(".grant-pick input:checked").forEach((c) => {
      const [sid, aid] = c.value.split(":");
      (bySleigh[sid] ??= []).push(aid);
    });
    const until = f.get("until") ? `${f.get("until")}T23:59:59.000Z` : undefined;
    try {
      const r = await api("/api/workshop/elves", {
        body: {
          name: f.get("name"),
          email: f.get("email"),
          role: f.get("role"),
          grants: Object.entries(bySleigh).map(([sleighId, actions]) => ({ sleighId, actions, until })),
        },
      });
      m.querySelector(".modal").innerHTML = `<h2>${esc(r.elf.name)} is invited 🎄</h2>
        <p class="muted">Send them this link. It's shown once and signs them in to the elf portal. It is not a password to anything.</p>
        <div class="invite">${esc(r.inviteUrl)}</div><div class="row"><button class="btn" data-x>Done</button></div>`;
      m.querySelector("[data-x]").onclick = () => m.remove();
    } catch (e) {
      toast(e.message, "bad");
    }
  };
}

// ── actions ──
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button");
  if (!t) return;
  try {
    if (t.dataset.approve) {
      t.disabled = true;
      await api(`/api/workshop/runs/${t.dataset.approve}/decide`, { body: { approve: true } });
    } else if (t.dataset.decline) {
      t.disabled = true;
      await api(`/api/workshop/runs/${t.dataset.decline}/decide`, { body: { approve: false } });
    } else if (t.dataset.spare) {
      t.disabled = true;
      await api(`/api/workshop/runs/${t.dataset.spare}/spare-key`, { body: {} });
    } else if (t.dataset.remove) {
      confirmRemove(state.elves.find((e) => e.id === t.dataset.remove));
    } else if (t.dataset.reissue) {
      const r = await api(`/api/workshop/elves/${t.dataset.reissue}/reissue`, { body: {} });
      const m = modal(`<h2>New invite link</h2><p class="muted">Shown once. The old link and sessions stop working.</p>
        <div class="invite">${esc(r.inviteUrl)}</div><div class="row"><button class="btn" data-x>Done</button></div>`);
      m.querySelector("[data-x]").onclick = () => m.remove();
    } else if (t.dataset.pause) {
      await api(`/api/workshop/sleighs/${t.dataset.pause}/pause`, { body: { paused: t.dataset.paused !== "1" } });
    } else if (t.dataset.rotate) {
      await api(`/api/demo/rotate`, { body: { sleighId: t.dataset.rotate } });
    } else if (t.id === "invite") {
      inviteModal();
    } else if (t.id === "sync") {
      const r = await api("/api/workshop/sync", { body: {} });
      toast(`1Password: ${r.found} tagged login${r.found === 1 ? "" : "s"}${r.warnings.length ? ` · ${r.warnings[0]}` : ""}`);
    } else if (t.id === "reset") {
      await api("/api/demo/reset", { body: {} });
      seen.clear();
      prevStats = null;
      await load();
    }
  } catch (e) {
    t.disabled = false;
    toast(e.message, "bad");
  }
});

$("captcha")?.addEventListener("change", (e) => api("/api/demo/captcha", { body: { site: "snowpost", on: e.target.checked } }));

listen("/api/workshop/events", {
  activity: (a) => {
    if (!state) return;
    if (!state.activity.some((x) => x.id === a.id)) state.activity.push(a);
    renderFeed();
  },
  run: reload,
  state: () => {
    seen.clear();
    prevStats = null;
    reload();
  },
  elf: reload,
  sleigh: reload,
});

stringLights($("lights"));
addEventListener("resize", debounce(() => stringLights($("lights")), 200));
soundControls($("sound"));
decorate();
load();
setInterval(() => state && renderRuns(), 30_000);
