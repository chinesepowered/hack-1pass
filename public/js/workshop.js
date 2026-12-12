import { api, esc, ago, clock, avatar, toast, stepper, statusChip, listen, debounce, capy, actIcon, patchList } from "./common.js";
import { icon, stamp, postmark, sleighIcon, seal } from "./icons.js";
import { play, soundControls } from "./sound.js";
import { decorate } from "./decor.js";

const qs = new URLSearchParams(location.search);
if (qs.has("embed")) document.body.classList.add("embed");

let state = null;
let prevStats = null;
const lastStatus = new Map(); // run id -> status, to ring the right bell (and strike the postmark) on changes
const lastSpare = new Set();
const justDelivered = new Set();
const justReturned = new Set();
const $ = (id) => document.getElementById(id);

function ringBells(runs) {
  const first = lastStatus.size === 0;
  let delivered = false;
  for (const r of runs) {
    const before = lastStatus.get(r.id);
    if (!first && before !== r.status) {
      if (r.status === "done") {
        justDelivered.add(r.id);
        delivered = true;
      } else if (r.status === "awaiting_approval" || r.status === "needs_human") play("chime");
      else if (r.status === "blocked" || r.status === "denied") {
        justReturned.add(r.id);
        play("nope");
      }
    }
    if (!first && r.spareKey && !lastSpare.has(r.id)) play("sparkle");
    lastStatus.set(r.id, r.status);
    if (r.spareKey) lastSpare.add(r.id);
  }
  if (delivered) {
    play("stamp");
    play("jingle");
    window.secretSantaFlyover?.(6);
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
  renderReceipt();
  renderSleighs();
  renderElves();
  renderRuns();
  renderFeed();
  renderAudit();
}

function renderTop() {
  const { owner, integrations, mode } = state;
  $("org").textContent = `${owner.org} · post office`;
  const op = integrations.onePassword;
  const pills = [];
  if (mode === "demo") pills.push(`<span class="pill demo" title="A demo vault and a demo bot stand in for 1Password and Grok Bot">Demo mode</span>`);
  pills.push(
    `<span class="pill key" title="${esc(op.label)}">${icon("lock", 15)}1Password<span class="sub"> · ${esc(
      op.kind === "desktop-app" ? "desktop app" : op.kind === "service-account" ? "service account" : "demo vault",
    )}</span></span>`,
  );
  pills.push(
    `<span class="pill key ${integrations.grokBot.configured || mode === "demo" ? "" : "off"}">${icon("bot", 15)}Grok Bot<span class="sub"> · ${
      mode === "demo" ? "demo stand-in" : integrations.grokBot.configured ? "routine linked" : "not linked"
    }</span></span>`,
  );
  pills.push(
    `<span class="pill scr">${icon("shield", 15)}Screening · ${esc(
      integrations.grokApi.model ? `Grok ${integrations.grokApi.model.replace(/^grok-/, "")} + rules` : "rules",
    )}</span>`,
  );
  $("pills").innerHTML = pills.join("");
  $("who").innerHTML = `${avatar(owner.name, "#f2b233")} <span>${esc(owner.name)}</span>`;
  $("demo-dock").hidden = mode !== "demo";
}

/** One line of receipt: the zero-passwords claim, its proof, and the day's tallies. */
function renderReceipt() {
  const s = state.stats;
  const shared = s.passwordsSharedWithPeople;
  const bump = (k) => (prevStats && prevStats[k] !== s[k] ? "bump" : "");
  const n = s.runsDone;
  const demo = state.mode === "demo";
  const via = demo ? "from the demo vault, standing in for 1Password," : "through 1Password";
  const proof = shared
    ? `Only as a one-time 1Password spare key: it opens once, for one email, then it's gone. Every other sign-in went ${demo ? "through the demo vault, standing in for 1Password" : "through 1Password"}.`
    : n
      ? `Santa signed in ${via} for all ${n} deliver${n === 1 ? "y" : "ies"}. No person, and no AI, saw a password.`
      : `Santa signs in ${via.replace(/,$/, "")}. No person, and no AI, sees a password.`;
  $("kpis").innerHTML = `
    <div class="claim ${shared ? "used" : ""}" data-kpi="passwordsSharedWithPeople">
      <span class="seal">${seal(!shared)}</span>
      <span class="k">Passwords sent by post</span><span class="v num ${bump("passwordsSharedWithPeople")}">${shared}</span>
    </div>
    <p class="proof">${esc(proof)}</p>
    <div class="tallies">
      <span data-kpi="runsDone"><b class="num ${bump("runsDone")}">${s.runsDone}</b> delivered</span>
      <span data-kpi="avgSecondsToDone"><b class="num">${s.avgSecondsToDone == null ? "–" : `${s.avgSecondsToDone}s`}</b> average</span>
      <span data-kpi="pendingApprovals" class="${s.pendingApprovals ? "alert" : ""}"><b class="num ${bump("pendingApprovals")}">${s.pendingApprovals}</b> waiting on you</span>
      <span data-kpi="rotationsAvoided"><b class="num ${bump("rotationsAvoided")}">${s.rotationsAvoided}</b> password change${s.rotationsAvoided === 1 ? "" : "s"} avoided</span>
    </div>`;
  prevStats = { ...s };
}

function renderSleighs() {
  $("sleigh-count").textContent = state.sleighs.length;
  $("sleighs").innerHTML = state.sleighs
    .map((s) => {
      const paused = s.status === "paused";
      const riders = s.riders.map((r) => avatar(r.name, r.color, "sm")).join("");
      const actions = s.actions.map((a) => `<span class="tag">${esc(a.label)}</span>`).join("");
      const rot = s.needsRotation
        ? `<div class="rotate-note">${icon("refresh", 16)}<div><b>Change this password in 1Password.</b> ${esc(s.needsRotation.reason)}</div>
            ${state.mode === "demo" ? `<button class="btn sm gold" data-rotate="${esc(s.id)}">I changed it in 1Password</button>` : ""}</div>`
        : "";
      const vaultWarn = s.login.vaultIsPersonal ? "" : ` <span class="ink warn" title="Grok Bot signs in only with Personal or Private vault logins">Move to Private vault</span>`;
      return `<div class="sleigh ${paused ? "paused" : ""}" data-sleigh="${esc(s.id)}">
        ${stamp(s.id, 60)}
        <div class="info">
          <div class="name-row"><span class="name">${esc(s.name)}</span>${paused ? `<span class="ink warn">Paused</span>` : `<span class="ink good">In service</span>`}</div>
          <div class="handle">${esc(s.handle ?? s.kind)}</div>
          <div class="login">${icon("lock", 14)}<span>1Password login “${esc(s.login.title)}” · ${esc(s.login.vaultName)} vault</span>${vaultWarn}</div>
        </div>
        <div class="acts">${actions}</div>
        <div class="foot">
          <div class="riders" title="Elves who can ask for this">${riders || `<span class="faint">Nobody yet</span>`}</div>
          <span class="spacer"></span>
          <button class="btn sm" data-pause="${esc(s.id)}" data-paused="${paused ? "1" : "0"}">${icon(paused ? "play" : "pause", 14)}${paused ? "Resume" : "Pause"}</button>
        </div>
        ${rot}
      </div>`;
    })
    .join("");
}

function accessChips(e) {
  if (e.removedAt) return `<span class="tag">Removed ${esc(ago(e.removedAt))}</span>`;
  return e.grants
    .map((g) => {
      const s = state.sleighs.find((x) => x.id === g.sleighId);
      if (!s) return "";
      const labels = g.actions.map((a) => s.actions.find((x) => x.id === a)?.label ?? a).join(", ");
      const until = g.until ? ` · until ${new Date(g.until).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "";
      return `<span class="tag">${icon(sleighIcon(s.id), 13)}${esc(labels)}${esc(until)}</span>`;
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
        ${avatar(e.name, e.color, "lg")}
        <div class="meta"><div class="nm">${esc(e.name)}</div><div class="role">${esc(e.role)} · ${esc(e.email)}</div>
          <div class="access">${accessChips(e)}</div></div>
        ${
          e.removedAt
            ? ""
            : `<div class="acts"><button class="btn sm danger" data-remove="${esc(e.id)}">Remove</button>
          <button class="btn sm" data-reissue="${esc(e.id)}" title="New invite link (signs out the old one)">Invite link</button></div>`
        }
      </div>`,
    )
    .join("");
}

function paramsHtml(r) {
  return r.paramsDisplay
    .map((p) =>
      p.label === "Post text"
        ? `<div class="quote">${esc(p.value)}</div>`
        : `<div class="param"><span class="k">${esc(p.label)}</span>${esc(p.value)}</div>`,
    )
    .join("");
}

/** A request is an envelope: from an elf, stamped with the account, postmarked when Santa delivers. */
function runHtml(r) {
  const cls = { awaiting_approval: "awaiting", blocked: "blocked", denied: "denied", needs_human: "needs" }[r.status] ?? "";
  const scr =
    r.screening && r.screening.verdict !== "allow"
      ? `<span class="ink ${r.screening.verdict === "block" ? "bad" : "warn"}" title="${esc(r.screening.reasons.join(" "))}">${icon("shield", 13)}${esc(
          r.screening.engine.includes("grok") ? "Grok + rules" : "Rules",
        )}: ${esc(r.screening.verdict)}</span>`
      : "";
  let mark = "";
  if (r.status === "done") mark = postmark(r.result?.at ?? r.updatedAt);
  else if (r.status === "blocked" || r.status === "denied") mark = `<span class="rts">Return to sender</span>`;

  let body = paramsHtml(r);
  if (r.status === "awaiting_approval") {
    body += `<div class="ask"><span class="why">${icon("bell", 16)}<span>${esc(r.approval.reason ?? "Needs your approval.")}</span></span>
      <button class="btn go" data-approve="${esc(r.id)}">${icon("check", 16)}Approve</button><button class="btn" data-decline="${esc(r.id)}">Decline</button></div>`;
  }
  if ((r.status === "blocked" || r.status === "denied" || r.status === "cancelled") && r.denialReason) {
    body += `<div class="reason">${icon("shield", 16)}<span>${esc(r.denialReason)}</span></div>`;
  }
  if (r.status === "in_progress" && r.progress.length) {
    body += `<div class="latest">${capy()}<span>${esc(r.progress[r.progress.length - 1].step)}</span></div>`;
  }
  if (r.result) {
    const link = r.result.evidenceUrl ? `<a href="${esc(r.result.evidenceUrl)}" target="_blank" rel="noopener">View${icon("external", 13)}</a>` : "";
    const ico = r.status === "done" ? "gift" : r.status === "needs_human" ? "hand" : "alert";
    body += `<div class="result ${r.status === "done" ? "good" : "warn"}">${icon(ico, 16)}<span>${esc(r.result.summary)}</span>${link}
      ${r.seconds != null ? `<span class="faint">· ${r.seconds}s</span>` : ""}</div>`;
  }
  if (r.status === "needs_human" && !r.spareKey) {
    body += `<div class="ask"><span class="why">${icon("hand", 16)}<span>Santa can't finish this one alone.</span></span>
      <button class="btn gold" data-spare="${esc(r.id)}">${icon("key", 16)}Give ${esc(r.elf.name)} a one-time spare key</button></div>`;
  }
  if (r.spareKey) {
    body += `<div class="keyline">${icon("key", 15)}<span>1Password spare key for ${esc(r.spareKey.recipient)} · opens once · gone at ${esc(clock(r.spareKey.expiresAt))}</span></div>`;
  }
  return `<article class="run ${cls} st-${esc(r.status)}" data-run="${esc(r.id)}">
    <div class="env">
      <div class="addr">
        <div class="from">${avatar(r.elf.name, r.elf.color, "sm")}<span>From <b>${esc(r.elf.name)}</b></span><span class="when">${esc(r.id)} · ${esc(ago(r.createdAt))}</span></div>
        <div class="title">${esc(r.action.label)} <span class="on">on</span> ${esc(r.sleigh.name)}</div>
        <div class="meta">${statusChip(r.status)}${scr}</div>
      </div>
      <div class="corner">${stamp(r.sleigh.id, 54)}${mark}</div>
    </div>
    ${stepper(r)}${body}</article>`;
}

function renderRuns() {
  const runs = state.runs;
  $("run-count").textContent = runs.length;
  const pending = runs.filter((r) => r.status === "awaiting_approval");
  const rest = runs.filter((r) => r.status !== "awaiting_approval").slice(0, 14);
  $("mail-hint").innerHTML = pending.length ? `<span class="ink warn">${icon("bell", 13)}${pending.length} waiting for your OK</span>` : "";
  const list = $("runs");
  if (!runs.length) {
    list.innerHTML = `<div class="empty">${capy("capy-empty")}<span>The mailbag is empty. When an elf writes to Santa, the letter lands here.</span></div>`;
    return;
  }
  patchList(list, [...pending, ...rest].map((r) => ({ key: r.id, html: runHtml(r) })));
  for (const id of justDelivered) list.querySelector(`[data-key="${id}"] .postmark`)?.classList.add("fresh");
  for (const id of justReturned) list.querySelector(`[data-key="${id}"] .rts`)?.classList.add("fresh");
  justDelivered.clear();
  justReturned.clear();
}

function feedHtml(a) {
  const santa = /^Santa \(|^Capy/.test(a.actor);
  return `<div class="act ${esc(a.tone)}"><span class="i ${santa ? "capy" : ""}">${santa ? capy() : icon(actIcon(a.icon), 15)}</span>
    <div class="tx"><span class="who">${esc(a.actor)}<span class="t">${esc(clock(a.at))}</span></span><span class="what">${esc(a.text)}</span></div></div>`;
}

function fadeIfMore(el) {
  const more = el.scrollHeight - el.clientHeight - el.scrollTop > 4;
  el.classList.toggle("more", more);
}
["feed", "audit"].forEach((id) => $(id).addEventListener("scroll", (e) => fadeIfMore(e.target), { passive: true }));

function renderFeed() {
  const items = [...state.activity].reverse().slice(0, 60);
  patchList($("feed"), items.map((a) => ({ key: String(a.id), html: feedHtml(a) })), { enterClass: "new" });
  fadeIfMore($("feed"));
}

function renderAudit() {
  const v = state.audit.verification;
  $("audit-head").innerHTML = v.ok
    ? `<span class="ink good">${icon("check", 13)}Checked twice</span><span>Every hash and every link verified · head <code>${esc(v.headHash.slice(0, 10))}</code></span>`
    : `<span class="ink bad">${icon("alert", 13)}Tampered</span><span>The chain breaks at entry ${v.brokenAt}</span>`;
  $("list-count").textContent = `${v.checked} entries`;
  $("audit").innerHTML = `<div class="row head" aria-hidden="true"><span>No.</span><span>Time</span><span>Entry</span><span>Seal</span></div>` + state.audit.recent
    .map(
      (e) => `<div class="row" title="${esc(e.detail)}"><span class="seq num">#${e.seq}</span><span class="tm num">${esc(clock(e.at))}</span>
        <span class="what"><strong>${esc(e.actor)}</strong> · ${esc(e.action)}${e.runId ? ` · ${esc(e.runId)}` : ""} <span class="faint">${esc(e.detail)}</span></span>
        <span class="hash">${esc(e.hash.slice(0, 8))}</span></div>`,
    )
    .join("");
  fadeIfMore($("audit"));
}

// ── dialogs ──
function modal(html, label) {
  const back = document.createElement("div");
  back.className = "modal-back";
  back.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
  const opener = document.activeElement;
  const close = () => {
    back.remove();
    opener?.focus?.();
  };
  back.addEventListener("click", (e) => {
    if (e.target === back) close();
  });
  back.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  document.body.appendChild(back);
  back._close = close;
  setTimeout(() => back.querySelector("input, button")?.focus(), 30);
  return back;
}

function confirmRemove(elf) {
  const m = modal(
    `<h2>Remove ${esc(elf.name)}?</h2>
    <p class="muted">Their access ends right now, and any letters still waiting are cancelled.</p>
    <p class="fact">${icon("check", 18)}<span>Passwords to change: none. ${esc(elf.name)} never had one.</span></p>
    <div class="row"><button class="btn" data-x>Keep ${esc(elf.name)}</button><button class="btn danger" data-ok>Remove ${esc(elf.name)}</button></div>`,
    `Remove ${elf.name}`,
  );
  m.querySelector("[data-x]").onclick = () => m._close();
  m.querySelector("[data-ok]").onclick = async () => {
    m._close();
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
    .flatMap((s) =>
      s.actions.map((a) => `<label><input type="checkbox" value="${esc(s.id)}:${esc(a.id)}"> ${icon(sleighIcon(s.id), 15)} ${esc(s.name)}: ${esc(a.label)}</label>`),
    )
    .join("");
  const m = modal(
    `<h2>Invite an elf</h2><p class="muted">They get an invite link, never a password.</p>
    <form id="inv"><label for="inv-name">Name</label><input type="text" id="inv-name" name="name" required>
    <label for="inv-email">Email</label><input type="email" id="inv-email" name="email" required>
    <label for="inv-role">Role</label><input type="text" id="inv-role" name="role" placeholder="Weekend volunteer">
    <label>What can they ask Santa to do?</label><div class="grant-pick">${picks}</div>
    <label for="inv-until">Access ends (optional)</label><input type="date" id="inv-until" name="until">
    <div class="row"><button type="button" class="btn" data-x>Cancel</button><button class="btn primary">${icon("send", 16)}Create invite</button></div></form>`,
    "Invite an elf",
  );
  m.querySelector("[data-x]").onclick = () => m._close();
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
      m.querySelector(".modal").innerHTML = `<h2>${esc(r.elf.name)} is invited</h2>
        <p class="muted">Send them this link. It's shown once and signs them in to the elf portal. It is not a password to anything.</p>
        <div class="invite">${esc(r.inviteUrl)}</div><div class="row"><button class="btn" data-x>Done</button></div>`;
      m.querySelector("[data-x]").onclick = () => m._close();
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
      const m = modal(
        `<h2>New invite link</h2><p class="muted">Shown once. The old link and its sessions stop working.</p>
        <div class="invite">${esc(r.inviteUrl)}</div><div class="row"><button class="btn" data-x>Done</button></div>`,
        "New invite link",
      );
      m.querySelector("[data-x]").onclick = () => m._close();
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
      prevStats = null;
      lastStatus.clear();
      $("feed").innerHTML = "";
      $("runs").innerHTML = "";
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
    prevStats = null;
    lastStatus.clear();
    $("feed").innerHTML = "";
    $("runs").innerHTML = "";
    reload();
  },
  elf: reload,
  sleigh: reload,
});

// static icons in the headings and buttons
$("t-sleighs").innerHTML = icon("sleigh", 19);
$("t-elves").innerHTML = icon("users", 19);
$("t-mail").innerHTML = icon("inbox", 19);
$("t-feed").innerHTML = icon("mail", 19);
$("t-list").innerHTML = icon("list", 19);
$("sync").innerHTML = `${icon("refresh", 15)}1Password`;
$("invite").innerHTML = `${icon("userPlus", 15)}Invite`;

soundControls($("sound"));
decorate();
load();
setInterval(() => state && renderRuns(), 30_000);
