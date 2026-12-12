// Shared helpers for the Secret Santa pages. No framework, no build step.
import { icon } from "./icons.js";

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export async function api(path, opts = {}) {
  const res = await fetch(path, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers: opts.body ? { "content-type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: "same-origin",
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error(data?.error ?? `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function ago(iso) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 10) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function clock(iso) {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function isLight(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? ""));
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
}

export function avatar(name, color, size = "") {
  return `<span class="avatar ${size} ${isLight(color) ? "light" : ""}" style="--c:${esc(color)}" aria-hidden="true">${esc((name || "?").slice(0, 1).toUpperCase())}</span>`;
}

export const CAPY = "/assets/img/capy-face.svg";
export const capy = (cls = "capy-ava") => `<img class="${cls}" src="${CAPY}" alt="">`;

/** "13 sleeps till Christmas" */
export function sleepsTillChristmas(now = new Date()) {
  const y = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
  const xmas = new Date(y, 11, 25);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((xmas - today) / 86400000);
  if (days === 0) return "Merry Christmas!";
  if (days === 1) return "1 sleep till Christmas";
  return `${days} sleeps till Christmas`;
}

export function toast(msg, tone = "", ico = tone === "bad" ? "alert" : "check") {
  let wrap = document.querySelector(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    wrap.setAttribute("role", "status");
    document.body.appendChild(wrap);
  }
  const t = document.createElement("div");
  t.className = `toast ${tone}`;
  t.innerHTML = `${icon(ico, 18)}<span></span>`;
  t.querySelector("span").textContent = msg;
  wrap.appendChild(t);
  setTimeout(() => t.remove(), 4200);
}

/** The route a letter takes. Shared by the dashboard and the elf portal. */
export function stepper(run) {
  const s = run.status;
  const needsApproval = run.approval?.required;
  const order = ["asked", "checked", "approved", "bot", "done"];
  const labels = {
    asked: "Posted",
    checked: "Checked",
    approved: needsApproval ? "Owner OK" : "Auto OK",
    bot: "Santa",
    done: s === "failed" ? "Failed" : s === "needs_human" ? "Needs a human" : "Delivered",
  };
  const icons = {
    asked: icon("mail", 12),
    checked: icon("shield", 12),
    approved: icon("check", 12),
    bot: `<img class="capy-mini" src="${CAPY}" alt="">`,
    done: s === "needs_human" ? icon("hand", 12) : s === "failed" ? icon("x", 12) : icon("gift", 12),
  };
  let reached = 0;
  let mode = "on";
  let stopAt = -1;
  switch (s) {
    case "denied":
    case "blocked":
      reached = 0; stopAt = 1; break;
    case "awaiting_approval":
      reached = 1; mode = "wait"; break;
    case "rejected":
    case "cancelled":
      reached = 1; stopAt = 2; break;
    case "approved":
      reached = 2; mode = "now"; break;
    case "in_progress":
      reached = 3; mode = "now"; break;
    case "done":
      reached = 4; break;
    case "failed":
    case "needs_human":
      reached = 3; stopAt = 4; break;
  }
  if (stopAt === 1) icons.checked = icon("x", 12);
  if (stopAt === 2) icons.approved = icon("x", 12);
  return `<div class="steps">${order
    .map((k, i) => {
      let cls = "";
      if (i <= reached) cls = "on";
      if (k === "done" && s === "done") cls = "on done";
      if (i === reached + 1 && (mode === "wait" || mode === "now") && stopAt < 0) cls = mode;
      if (i === stopAt) cls = s === "needs_human" ? "wait" : "stop";
      return `<span class="step ${cls}"><span class="b">${icons[k]}</span>${esc(labels[k])}</span>`; // icons are trusted markup
    })
    .join("")}</div>`;
}

export const STATUS = {
  denied: ["Refused", "bad"],
  blocked: ["Blocked", "bad"],
  awaiting_approval: ["Waiting for your OK", "warn"],
  approved: ["With Santa", "bot"],
  in_progress: ["Out for delivery", "bot"],
  done: ["Delivered", "good"],
  failed: ["Failed", "bad"],
  needs_human: ["Needs a human", "warn"],
  rejected: ["Declined", "bad"],
  cancelled: ["Cancelled", ""],
};

/** A status as an ink stamp. The elf sees "Waiting for an OK" instead of "your OK". */
export function statusChip(status, { elf = false } = {}) {
  let [label, tone] = STATUS[status] ?? [status, ""];
  if (elf && status === "awaiting_approval") label = "Waiting for an OK";
  return `<span class="ink ${tone}">${esc(label)}</span>`;
}

/** The server labels activity with an emoji; the UI draws its own icon for each. */
const ACT_ICONS = {
  "🚫": "x", "📨": "mail", "✅": "check", "🛷": "sleigh", "👍": "check", "✋": "hand", "📲": "bot",
  "🎅": "sleigh", "🎁": "gift", "⚠️": "alert", "🔁": "refresh", "🔄": "refresh", "🧝": "userPlus",
  "🎟️": "key", "⏸️": "pause", "▶️": "play", "🎄": "tree", "🛡️": "shield", "🔔": "bell", "📭": "inbox",
  "🙋": "hand", "🗝️": "key", "🧹": "check", "🔐": "lock",
};
export const actIcon = (emoji) => ACT_ICONS[emoji] ?? "star";

export function listen(url, handlers) {
  let es;
  let closed = false;
  const open = () => {
    es = new EventSource(url);
    for (const [type, fn] of Object.entries(handlers)) es.addEventListener(type, (e) => fn(JSON.parse(e.data)));
    es.onerror = () => {
      es.close();
      if (!closed) setTimeout(open, 2000);
    };
  };
  open();
  return () => {
    closed = true;
    es?.close();
  };
}

export function debounce(fn, ms) {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

/**
 * Keyed list update: only envelopes whose markup changed are replaced, new ones slide in,
 * and nothing that stayed the same re-animates. `items` is [{ key, html }].
 */
export function patchList(container, items, { enterClass = "enter" } = {}) {
  const existing = new Map([...container.children].filter((el) => el.dataset.key).map((el) => [el.dataset.key, el]));
  const keep = new Set();
  const first = existing.size === 0;
  let prev = null;
  const created = [];
  for (const { key, html } of items) {
    keep.add(key);
    let el = existing.get(key);
    if (!el || el._html !== html) {
      const tmp = document.createElement("div");
      tmp.innerHTML = html.trim();
      const fresh = tmp.firstElementChild;
      fresh.dataset.key = key;
      fresh._html = html;
      if (el) el.replaceWith(fresh);
      else {
        if (!first) fresh.classList.add(enterClass);
        created.push(fresh);
      }
      el = fresh;
    }
    const want = prev ? prev.nextElementSibling : container.firstElementChild;
    if (want !== el) container.insertBefore(el, want);
    prev = el;
  }
  for (const [key, el] of existing) if (!keep.has(key)) el.remove();
  [...container.children].forEach((el) => {
    if (!el.dataset.key) el.remove();
  });
  return created;
}
