import { api, esc, ago, clock, avatar, toast, stepper, statusChip, listen, debounce, capy, sleepsTillChristmas, patchList } from "./common.js";
import { icon, stamp, postmark } from "./icons.js";
import { play, soundControls } from "./sound.js";
import { decorate } from "./decor.js";

const qs = new URLSearchParams(location.search);
if (qs.has("embed")) document.body.classList.add("embed");
const $ = (id) => document.getElementById(id);
let me = null;
let shellKey = "";
const drafts = {}; // keep what the elf typed across live updates
const seen = new Map(); // run id -> status, for bells and the postmark when Santa delivers
const justDelivered = new Set();
const justReturned = new Set();

function ringBells(runs) {
  const first = seen.size === 0;
  let delivered = false;
  for (const r of runs) {
    const before = seen.get(r.id);
    if (!first && before && before !== r.status) {
      if (r.status === "done") {
        justDelivered.add(r.id);
        delivered = true;
      } else if (r.status === "needs_human") play("chime");
      else if (r.status === "blocked" || r.status === "denied") justReturned.add(r.id);
    }
    if (!first && r.spareKey?.link && !seen.has(`${r.id}:spare`)) play("sparkle");
    seen.set(r.id, r.status);
    if (r.spareKey?.link) seen.set(`${r.id}:spare`, true);
  }
  if (delivered) {
    play("stamp");
    play("jingle");
    window.secretSantaFlyover?.(5);
  }
}

async function load() {
  try {
    me = await api("/api/elf/me");
    ringBells(me.runs);
    render();
  } catch (e) {
    if (e.status === 403 && e.data?.removed) return renderGone(e.data);
    shellKey = "";
    $("main").innerHTML = `<div class="card gone"><img class="capy" src="/assets/img/capy-claus.svg" alt="Capy Claus">
      <h1>No valid elf pass</h1><p>Ask the owner for an invite link. It signs you in here, and it's never a password to anything.</p></div>`;
  }
}
const reload = debounce(load, 120);

function renderGone(d) {
  $("who").innerHTML = avatar(d.name, "#8a93a8");
  const fresh = seen.size > 0 && !seen.has("gone");
  if (fresh) play("nope");
  seen.set("gone", true);
  shellKey = "";
  $("main").innerHTML = `<div class="card gone"><img class="capy" src="/assets/img/capy-claus.svg" alt="Capy Claus">
    <span class="rts ${fresh ? "fresh" : ""}">Return to sender</span>
    <h1>Your access was removed</h1>
    <p>${esc(d.owner?.name ?? "The owner")} took ${esc(d.name)} off the sleigh ${d.removedAt ? esc(ago(d.removedAt)) : ""}.</p>
    <p>You never had any of the passwords, so there's nothing to hand back. Thanks for helping out!</p></div>`;
}

function money(n) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function field(sleigh, action, p) {
  const id = `${sleigh.id}-${action.id}-${p.name}`;
  const v = drafts[id] ?? "";
  if (p.kind === "longtext")
    return `<div class="dear" aria-hidden="true">Dear Santa,</div><label class="sr" for="${id}">${esc(p.label)}</label><textarea id="${id}" name="${esc(p.name)}" maxlength="${p.maxLength ?? 1000}" placeholder="${esc(p.placeholder ?? "")}" ${p.required ? "required" : ""}>${esc(v)}</textarea>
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
  return `<form class="action" data-sleigh="${esc(s.id)}" data-action="${esc(a.id)}" novalidate>
    <div class="lh"><h3>${esc(a.label)}</h3><span class="by-sleigh" aria-hidden="true">By sleigh</span></div>
    <p class="desc">${esc(a.description)}</p>
    ${a.params.map((p) => field(s, a, p)).join("")}
    <div class="foot">${priced ? `<span class="total num" data-total></span>` : ""}<span class="note">${esc(approvalNote(a))}</span>
      <button class="btn primary" type="submit">${icon("send", 16)}Ask Santa</button></div></form>`;
}

/** The elf's own letter, coming back postmarked. */
function myRun(r) {
  const text = r.params?.text ? `<div class="quote">${esc(r.params.text)}</div>` : "";
  const facts = !text && r.paramsDisplay.length ? `<div class="facts">${r.paramsDisplay.map((p) => `${esc(p.label)}: ${esc(p.value)}`).join(" · ")}</div>` : "";
  let msg = "";
  if (r.status === "blocked" || r.status === "denied") msg = `<div class="msg bad">${icon("shield", 16)}<span>${esc(r.denialReason ?? "Not allowed.")}</span></div>`;
  else if (r.status === "awaiting_approval") msg = `<div class="msg warn">${icon("clock", 16)}<span>Waiting for ${esc(me.owner.name)}: ${esc(r.approval.reason ?? "")}</span></div>`;
  else if (r.status === "rejected") msg = `<div class="msg bad">${icon("hand", 16)}<span>${esc(me.owner.name)} declined this one.</span></div>`;
  else if (r.status === "in_progress" && r.progress.length) msg = `<div class="msg bot">${capy()}<span>${esc(r.progress[r.progress.length - 1].step)}</span></div>`;
  else if (r.status === "approved") msg = `<div class="msg bot">${icon("sleigh", 16)}<span>Santa has it.</span></div>`;
  if (r.result) {
    const ico = r.status === "done" ? "gift" : r.status === "needs_human" ? "hand" : "alert";
    msg += `<div class="msg ${r.status === "done" ? "good" : "warn"}">${icon(ico, 16)}<span>${esc(r.result.summary)}${
      r.result.evidenceUrl ? ` <a href="${esc(r.result.evidenceUrl)}" target="_blank" rel="noopener">See it</a>` : ""
    }</span></div>`;
  }
  if (r.spareKey?.link) {
    msg += `<div class="spare"><strong>${icon("key", 17)}${esc(me.owner.name)} sent you a one-time spare key</strong>
      <span>A 1Password link that opens once, only for ${esc(r.spareKey.recipient)}. Gone at ${esc(clock(r.spareKey.expiresAt))}.</span>
      <a class="btn sm" href="${esc(r.spareKey.link)}" target="_blank" rel="noopener">${icon("key", 14)}Open spare key</a></div>`;
  }
  let mark = "";
  if (r.status === "done") mark = postmark(r.result?.at ?? r.updatedAt);
  else if (r.status === "blocked" || r.status === "denied") mark = `<span class="rts">Return to sender</span>`;
  return `<article class="mr st-${esc(r.status)}" data-run="${esc(r.id)}">
    <div class="env"><div class="addr"><div class="title">${esc(r.action.label)} <span class="on">on</span> ${esc(r.sleigh.name)}</div>
      <div class="meta">${statusChip(r.status, { elf: true })}<span class="when">${esc(ago(r.createdAt))}</span></div></div>
      <div class="corner">${stamp(r.sleigh.id, 48)}${mark}</div></div>
    ${text}${facts}${stepper(r)}${msg}</article>`;
}

function render() {
  $("org").textContent = `${me.owner.org} · elf portal`;
  $("who").innerHTML = `${avatar(me.elf.name, me.elf.color)} <span>${esc(me.elf.name)}</span>`;
  // The letter-writing part only re-renders when what the elf may ask for changes, so typing is never interrupted.
  const key = JSON.stringify([me.elf.id, me.plainWords, me.sleighs]);
  if (key !== shellKey || !$("myruns")) {
    shellKey = key;
    renderShell();
  }
  renderMine();
}

function renderShell() {
  const sleighs = me.sleighs.length
    ? me.sleighs
        .map(
          (s) => `<section class="card sl"><div class="head">${stamp(s.id, 52)}
          <div class="hd"><div class="name">${esc(s.name)}</div><div class="sub">${esc(s.handle ?? s.kind)}${
            s.until ? ` · your access ends ${esc(new Date(s.until).toLocaleDateString("en-US", { month: "short", day: "numeric" }))}` : ""
          }</div></div>
          ${s.status === "paused" ? `<span class="ink warn">Paused</span>` : ""}</div>
          ${s.actions.map((a) => actionForm(s, a)).join("")}</section>`,
        )
        .join("")
    : `<div class="card sl"><p class="muted">You don't have access to any accounts right now.</p></div>`;
  const plain = me.plainWords
    ? `<section class="card plain"><label for="plain">Or just say it, and Grok fills in the letter</label>
       <div class="row"><input type="text" id="plain" placeholder="Post that we're closed on the 25th"><button class="btn" id="plain-go">${icon("pen", 15)}Fill in</button></div></section>`
    : "";
  $("main").innerHTML = `<section class="card hello"><h1>Ho ho ho, ${esc(me.elf.name)}!</h1>
      <p>Write to Santa, and ${esc(me.owner.name)}'s Grok Bot does it on ${esc(me.owner.org)}'s accounts.</p>
      <div class="nopw">${icon("lock", 16)}<span>You never need a password. Santa signs in with 1Password, and even Santa never sees it.</span></div>
      <div class="xmas-line">${icon("tree", 15)}${esc(sleepsTillChristmas())}</div>
      <img class="capy" src="/assets/img/capy-claus.svg" alt="Capy Claus"></section>
    ${sleighs}${plain}
    <h2 class="section-title mine">${icon("inbox", 19)}My letters <span class="count" id="mine-count"></span></h2>
    <div class="myruns" id="myruns"></div>`;
  updateTotals();
}

function renderMine() {
  const list = $("myruns");
  $("mine-count").textContent = me.runs.length;
  if (!me.runs.length) {
    list.innerHTML = `<div class="empty">No letters yet. Write to Santa above.</div>`;
    return;
  }
  patchList(list, me.runs.map((r) => ({ key: r.id, html: myRun(r) })));
  for (const id of justDelivered) list.querySelector(`[data-key="${id}"] .postmark`)?.classList.add("fresh");
  for (const id of justReturned) list.querySelector(`[data-key="${id}"] .rts`)?.classList.add("fresh");
  justDelivered.clear();
  justReturned.clear();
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
  if (el.getAttribute("aria-invalid") && String(el.value).trim()) {
    el.removeAttribute("aria-invalid");
    el.closest("form")?.querySelector(".form-err")?.remove();
  }
  const c = document.querySelector(`[data-count="${el.id}"]`);
  if (c) c.textContent = el.value.length;
  updateTotals();
});

/** An empty letter gets a note in the letter's own style, instead of the browser's bubble. */
function letterError(f, el) {
  f.querySelector(".form-err")?.remove();
  if (!el) return false;
  const msg = el.matches("textarea") ? "Write your letter first: tell Santa what to post." : `Fill in ${el.labels?.[0]?.textContent?.toLowerCase() ?? "this"} first.`;
  const note = document.createElement("p");
  note.className = "form-err";
  note.setAttribute("role", "alert");
  note.innerHTML = `${icon("alert", 15)}<span></span>`;
  note.querySelector("span").textContent = msg;
  (el.matches("textarea") ? el.nextElementSibling ?? el : el).after(note);
  el.setAttribute("aria-invalid", "true");
  el.focus();
  return true;
}

document.addEventListener("submit", async (e) => {
  const f = e.target.closest("form.action");
  if (!f) return;
  e.preventDefault();
  const missing = [...f.querySelectorAll("[required]")].find((el) => !String(el.value).trim());
  if (letterError(f, missing)) return;
  const params = {};
  f.querySelectorAll("[name]").forEach((el) => (params[el.name] = el.value));
  const btn = f.querySelector("button[type=submit]");
  btn.disabled = true;
  try {
    play("pop");
    const run = await api("/api/elf/runs", { body: { sleighId: f.dataset.sleigh, actionId: f.dataset.action, params } });
    f.querySelectorAll("[id]").forEach((el) => {
      delete drafts[el.id];
      if (el.matches("textarea")) el.value = "";
    });
    f.querySelectorAll("[data-count]").forEach((c) => (c.textContent = "0"));
    seen.set(run.id, run.status);
    if (run.status === "blocked" || run.status === "denied") {
      play("nope");
      toast(run.denialReason, "bad", "shield");
    } else if (run.status === "awaiting_approval") toast(`Sent to ${me.owner.name} for an OK`, "", "bell");
    else toast("Ho ho ho! Santa's on it", "", "send");
    await load();
  } catch (err) {
    toast(err.message, "bad");
    if (err.data?.removed) load();
  } finally {
    btn.disabled = false;
  }
});

document.addEventListener("click", async (e) => {
  const b = e.target.closest("#plain-go");
  if (!b) return;
  const msg = $("plain").value.trim();
  if (!msg) return;
  b.disabled = true;
  try {
    const { parsed } = await api("/api/elf/parse", { body: { message: msg } });
    if (!parsed) return toast("Grok couldn't match that to something you're allowed to ask.", "bad");
    for (const [k, v] of Object.entries(parsed.params)) drafts[`${parsed.sleighId}-${parsed.actionId}-${k}`] = String(v);
    shellKey = "";
    render();
    document.querySelector(`form[data-sleigh="${parsed.sleighId}"][data-action="${parsed.actionId}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    toast("Grok filled in the letter. Check it and press Ask Santa.", "", "pen");
  } catch (err) {
    toast(err.message, "bad");
  } finally {
    b.disabled = false;
  }
});

listen("/api/elf/events", { run: reload, elf: reload, sleigh: reload });
soundControls($("sound"));
decorate();
load();
setInterval(() => me && $("myruns") && renderMine(), 30_000);
