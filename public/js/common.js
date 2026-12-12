// Shared helpers for the Secret Santa pages. No framework, no build step.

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

export function avatar(name, color, size = "", hat = "elfhat") {
  return `<span class="avatar ${size} ${hat}" style="background:${esc(color)}">${esc((name || "?").slice(0, 1).toUpperCase())}</span>`;
}

export const CAPY = "/assets/img/capy-face.svg";
export const capy = (cls = "capy-ava") => `<img class="${cls}" src="${CAPY}" alt="Santa">`;

/** A string of twinkling Christmas lights. */
export function stringLights(el, n) {
  if (!el) return;
  const count = n ?? Math.max(14, Math.round(el.clientWidth / 34));
  el.innerHTML = Array.from({ length: count }, () => '<span class="bulb"></span>').join("");
}

/** "13 sleeps till Christmas" */
export function sleepsTillChristmas(now = new Date()) {
  const y = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
  const xmas = new Date(y, 11, 25);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((xmas - today) / 86400000);
  if (days === 0) return "🎄 Merry Christmas!";
  if (days === 1) return "🎄 1 sleep till Christmas";
  return `🎄 ${days} sleeps till Christmas`;
}

export function toast(msg, tone = "") {
  let wrap = document.querySelector(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    document.body.appendChild(wrap);
  }
  const t = document.createElement("div");
  t.className = `toast ${tone}`;
  t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(() => t.remove(), 4200);
}

/** Run status -> stepper. Shared by the dashboard and the elf portal. */
export function stepper(run) {
  const s = run.status;
  const needsApproval = run.approval?.required;
  const order = ["asked", "checked", "approved", "bot", "done"];
  const labels = {
    asked: "Wished",
    checked: "Checked",
    approved: needsApproval ? "Owner OK" : "Auto OK",
    bot: "Santa",
    done: s === "failed" ? "Failed" : s === "needs_human" ? "Needs a human" : "Delivered",
  };
  const icons = {
    asked: "📝",
    checked: "🛡",
    approved: "👍",
    bot: `<img class="capy-mini" src="/assets/img/capy-face.svg" alt="">`,
    done: s === "needs_human" ? "🙋" : s === "failed" ? "!" : "🎁",
  };
  let reached = 0;
  let mode = "on";
  let stopAt = -1;
  switch (s) {
    case "denied":
      reached = 0; stopAt = 1; break;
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
  return `<div class="steps">${order
    .map((k, i) => {
      let cls = "";
      if (i <= reached) cls = "on";
      if (i === reached + 1 && (mode === "wait" || mode === "now") && stopAt < 0) cls = mode;
      if (i === stopAt) cls = "stop";
      return `<span class="step ${cls}"><span class="b">${icons[k]}</span>${esc(labels[k])}</span>`; // icons are trusted markup
    })
    .join("")}</div>`;
}

export const STATUS = {
  denied: ["Refused", "bad"],
  blocked: ["Blocked", "bad"],
  awaiting_approval: ["Needs your OK", "warn"],
  approved: ["Queued for Santa", "bot"],
  in_progress: ["Santa is on it", "bot"],
  done: ["Delivered 🎁", "good"],
  failed: ["Failed", "bad"],
  needs_human: ["Needs a human", "warn"],
  rejected: ["Declined", "bad"],
  cancelled: ["Cancelled", ""],
};

export function statusChip(status) {
  const [label, tone] = STATUS[status] ?? [status, ""];
  return `<span class="chip ${tone}">${esc(label)}</span>`;
}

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
