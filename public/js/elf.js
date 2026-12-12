import { api, esc, ago, clock, avatar, toast, stepper, statusChip, listen, debounce, stringLights, sleepsTillChristmas } from "./common.js";
import { play, prefs, soundControls } from "./sound.js";
import { decorate } from "./decor.js";

const qs = new URLSearchParams(location.search);
if (qs.has("embed")) document.body.classList.add("embed");
const $ = (id) => document.getElementById(id);
let me = null;
const drafts = {}; // keep what the elf typed across live re-renders
const seen = new Map(); // run id -> status, for sleigh bells when Santa delivers

function ringBells(runs) {
  const first = seen.size === 0;
  for (const r of runs) {
    const before = seen.get(r.id);
    if (!first && before && before !== r.status) {
      if (r.status === "done") play("jingle");
      else if (r.status === "needs_human") play("chime");
    }
    if (!first && r.spareKey?.link && !seen.has(`${r.id}:spare`)) play("sparkle");
    seen.set(r.id, r.status);
    if (r.spareKey?.link) seen.set(`${r.id}:spare`, true);
  }
}

async function load() {
  try {
    me = await api("/api/elf/me");
    ringBells(me.runs);
    render();
  } catch (e) {
    if (e.status === 403 && e.data?.removed) return renderGone(e.data);
    $("main").innerHTML = `<div class="card gone"><div class="big">🎟️</div><h1>No valid elf pass</h1><p>Ask the owner for an invite link.</p></div>`;
  }
}
const reload = debounce(load, 120);

function renderGone(d) {
  $("who").innerHTML = avatar(d.name, "#666");
  if (!seen.has("gone")) {
    if (seen.size) play("nope");
    seen.set("gone", true);
  }
  $("main").innerHTML = `<div class="card gone snowcap"><img class="capy capy-bob" src="/assets/img/capy-claus.svg" alt="">
    <h1>Your access was removed</h1>
    <p>${esc(d.owner?.name ?? "The owner")} took ${esc(d.name)} off the sleigh ${d.removedAt ? esc(ago(d.removedAt)) : ""}.</p>
    <p>You never had any of the passwords, so there's nothing to hand back. Thanks for helping out! 🎄</p></div>`;
}

function money(n) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function field(sleigh, action, p) {
  const id = `${sleigh.id}-${action.id}-${p.name}`;
  const v = drafts[id] ?? "";
  if (p.kind === "longtext")
    return `<div class="dear">Dear Santa,</div><label class="sr" for="${id}">${esc(p.label)}</label><textarea id="${id}" name="${esc(p.name)}" maxlength="${p.maxLength ?? 1000}" placeholder="${esc(p.placeholder ?? "")}" ${p.required ? "required" : ""}>${esc(v)}</textarea>
      <div class="counter"><span data-count="${id}">${v.length}</span> / ${p.maxLength ?? 1000}</div>`;
  if (p.kind === "choice")
    return `<label for="${id}">${esc(p.label)}</label><select id="${id}" name="${esc(p.name)}">${Object.entries(p.choices)
      .map(([k, label]) => `<option value="${esc(k)}" ${v === k ? "selected" : ""}>${esc(label)}</option>`)
      .join("")}</select>`;
  if (p.kind === "number")
    return `<label for="${id}">${esc(p.label)}</label><input type="number" id="${id}" name="${esc(p.name)}" min="${p.min ?? ""}" max="${p.max ?? ""}" value="${esc(v || p.min || 1)}" ${p.required ? "required" : ""}>`;
  return `<label for="${id}">${esc(p.label)}</label><input type="text" id="${id}" name="${esc(p.name)}" value="${esc(v)}" maxlength="${p.maxLength ?? 200}">`;
}

function approvalNote(a) {
  if (a.approval.kind === "auto") return "Santa does this right away.";
  if (a.approval.kind === "owner") return `${me.owner.name} approves this first.`;
  return `Over ${money(a.approval.amount)} needs ${me.owner.name}'s OK.`;
}

function actionForm(s, a) {
  const priced = a.params.some((p) => p.kind === "choice") && a.approval.kind === "ownerAbove";
  return `<form class="action" data-sleigh="${esc(s.id)}" data-action="${esc(a.id)}">
    <h3>${esc(a.label)}</h3><p class="desc">${esc(a.description)}</p>
    ${a.params.map((p) => field(s, a, p)).join("")}
    <div class="foot">${priced ? `<span class="total" data-total></span>` : ""}<span class="note">${esc(approvalNote(a))}</span>
      <button class="btn primary" type="submit">🛷 Ask Santa</button></div></form>`;
}

function myRun(r) {
  const text = r.params?.text ? `<span class="quote">${esc(r.params.text)}</span>` : "";
  const facts = !text && r.paramsDisplay.length ? `<div class="msg muted">${r.paramsDisplay.map((p) => `${esc(p.label)}: ${esc(p.value)}`).join(" · ")}</div>` : "";
  let msg = "";
  if (r.status === "blocked" || r.status === "denied") msg = `<div class="msg bad">⛔ ${esc(r.denialReason ?? "Not allowed.")}</div>`;
  else if (r.status === "awaiting_approval") msg = `<div class="msg warn">⏳ Waiting for ${esc(me.owner.name)}: ${esc(r.approval.reason ?? "")}</div>`;
  else if (r.status === "rejected") msg = `<div class="msg bad">✋ ${esc(me.owner.name)} declined this one.</div>`;
  else if (r.status === "in_progress" && r.progress.length) msg = `<div class="msg" style="color:var(--ice)">🎅 ${esc(r.progress[r.progress.length - 1].step)}</div>`;
  else if (r.status === "approved") msg = `<div class="msg" style="color:var(--ice)">🛷 Santa has it.</div>`;
  if (r.result) {
    msg += `<div class="msg">${r.status === "done" ? "🎁" : r.status === "needs_human" ? "🙋" : "⚠️"} ${esc(r.result.summary)}
      ${r.result.evidenceUrl ? ` <a href="${esc(r.result.evidenceUrl)}" target="_blank" rel="noopener">See it ↗</a>` : ""}</div>`;
  }
  if (r.spareKey?.link) {
    msg += `<div class="spare"><strong>🗝️ ${esc(me.owner.name)} sent you a one-time spare key</strong>
      <span>1Password link · opens once · only for ${esc(r.spareKey.recipient)} · gone at ${esc(clock(r.spareKey.expiresAt))}</span>
      <a class="btn sm" href="${esc(r.spareKey.link)}" target="_blank" rel="noopener">Open spare key</a></div>`;
  }
  return `<div class="mr" data-run="${esc(r.id)}"><div class="top"><div class="title">${esc(r.sleigh.icon)} ${esc(r.action.label)}</div>${statusChip(r.status)}
    <span class="faint" style="font-size:12px">${esc(ago(r.createdAt))}</span></div>${text}${facts}${stepper(r)}${msg}</div>`;
}

function render() {
  $("org").textContent = `${me.owner.org} · elf portal`;
  $("who").innerHTML = `${avatar(me.elf.name, me.elf.color)} <span>${esc(me.elf.name)}</span>`;
  const sleighs = me.sleighs.length
    ? me.sleighs
        .map(
          (s) => `<section class="card sl snowcap"><div class="head"><div class="icon">${esc(s.icon)}</div>
          <div style="flex:1"><div class="name">${esc(s.name)}</div><div class="sub">${esc(s.handle ?? s.kind)}${
            s.until ? ` · your access ends ${esc(new Date(s.until).toLocaleDateString("en-US", { month: "short", day: "numeric" }))}` : ""
          }</div></div>
          ${s.status === "paused" ? `<span class="chip warn">Paused</span>` : ""}</div>
          ${s.actions.map((a) => actionForm(s, a)).join("")}</section>`,
        )
        .join("")
    : `<div class="card sl"><p class="muted">You don't have access to any sleighs right now.</p></div>`;
  const plain = me.plainWords
    ? `<section class="card plain"><label style="margin:0">Or just say it (Grok fills in the form)</label>
       <div class="row"><input type="text" id="plain" placeholder="Post that we're closed on the 25th"><button class="btn" id="plain-go">Fill in</button></div></section>`
    : "";
  $("main").innerHTML = `<section class="card hello snowcap"><h1>Ho ho ho, ${esc(me.elf.name)}!</h1>
      <p>Make a wish and Santa, ${esc(me.owner.name)}'s Grok Bot, does it on the bakery's accounts.</p>
      <div class="nopw">🔑 You'll never need a password. Santa signs in with 1Password, and even Santa never sees it.</div>
      <div class="xmas-line">${esc(sleepsTillChristmas())}</div>
      <img class="capy capy-bob" src="/assets/img/capy-claus.svg" alt="Capy Claus"></section>
    ${sleighs}${plain}
    <h2 class="section-title" style="margin:6px 4px 0">🎁 My wishes</h2>
    <div class="myruns">${me.runs.length ? me.runs.map(myRun).join("") : `<div class="empty">No wishes yet. Ask Santa above.</div>`}</div>`;
  updateTotals();
}

function updateTotals() {
  document.querySelectorAll("form.action").forEach((f) => {
    const out = f.querySelector("[data-total]");
    if (!out) return;
    const sel = f.querySelector("select");
    const qty = Number(f.querySelector('input[type="number"]')?.value || 0);
    const m = /\$([\d.,]+)/.exec(sel?.selectedOptions[0]?.textContent ?? "");
    const price = m ? Number(m[1].replace(/,/g, "")) : 0;
    const total = price * qty;
    const s = me.sleighs.find((x) => x.id === f.dataset.sleigh);
    const a = s?.actions.find((x) => x.id === f.dataset.action);
    const limit = a?.approval.kind === "ownerAbove" ? a.approval.amount : Infinity;
    out.textContent = money(total);
    out.classList.toggle("over", total > limit);
  });
}

document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.id) drafts[el.id] = el.value;
  const c = document.querySelector(`[data-count="${el.id}"]`);
  if (c) c.textContent = el.value.length;
  updateTotals();
});

document.addEventListener("submit", async (e) => {
  const f = e.target.closest("form.action");
  if (!f) return;
  e.preventDefault();
  const params = {};
  f.querySelectorAll("[name]").forEach((el) => (params[el.name] = el.value));
  const btn = f.querySelector("button[type=submit]");
  btn.disabled = true;
  try {
    play("pop");
    const run = await api("/api/elf/runs", { body: { sleighId: f.dataset.sleigh, actionId: f.dataset.action, params } });
    f.querySelectorAll("[id]").forEach((el) => delete drafts[el.id]);
    seen.set(run.id, run.status);
    if (run.status === "blocked" || run.status === "denied") {
      play("nope");
      toast(`⛔ ${run.denialReason}`, "bad");
    } else if (run.status === "awaiting_approval") toast(`🔔 Sent to ${me.owner.name} for an OK`);
    else toast("🛷 Ho ho ho! Santa's on it");
    await load();
  } catch (err) {
    toast(err.message, "bad");
    if (err.data?.removed) load();
  } finally {
    btn.disabled = false;
  }
});

document.addEventListener("click", async (e) => {
  if (e.target.id !== "plain-go") return;
  const msg = $("plain").value.trim();
  if (!msg) return;
  e.target.disabled = true;
  try {
    const { parsed } = await api("/api/elf/parse", { body: { message: msg } });
    if (!parsed) return toast("Grok couldn't match that to something you're allowed to ask.", "bad");
    for (const [k, v] of Object.entries(parsed.params)) drafts[`${parsed.sleighId}-${parsed.actionId}-${k}`] = String(v);
    render();
    document.querySelector(`form[data-sleigh="${parsed.sleighId}"][data-action="${parsed.actionId}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    toast("Grok filled in the form. Check it and press Ask Santa.");
  } catch (err) {
    toast(err.message, "bad");
  } finally {
    e.target.disabled = false;
  }
});

listen("/api/elf/events", { run: reload, elf: reload, sleigh: reload });
stringLights($("lights"));
soundControls($("sound"));
decorate({ ornaments: false });
void prefs;
load();
setInterval(() => me && !document.activeElement?.matches("textarea,input,select") && render(), 30_000);
