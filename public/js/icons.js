// Secret Santa's icon set: one 24px grid, 1.75 stroke, round caps. Authored for this app.
// Also the two postal marks: the perforated postage stamp (a shared account) and the red
// postmark that lands on a letter when Santa delivers it.

const P = {
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  inbox: '<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5.2 5h13.6L21 13v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/><path d="m11 13 9-9"/>',
  stamp: '<path d="M6 3h12v15H6z"/><path d="M9 7h6v6H9z"/><path d="M5 21h14"/>',
  sleigh: '<path d="M3 18h14a4 4 0 0 0 4-4"/><path d="M6 18l1-3M15 18l1-3"/><path d="M4 9h3l2 6h7l2-7"/><path d="M8 9V6"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5.5 12v8h13v-8M12 8v12"/><path d="M12 8C10.5 5 7 4 6.6 6S9.5 8 12 8m0 0c1.5-3 5-4 5.4-2S14.5 8 12 8"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 4.6a3.2 3.2 0 0 1 0 6.4M17.5 14.2A6 6 0 0 1 21 20"/>',
  userPlus: '<circle cx="10" cy="8" r="3.2"/><path d="M4 20a6 6 0 0 1 12 0"/><path d="M19 8v6M16 11h6"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.6"/>',
  pulse: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  bellOff: '<path d="M6 16v-5a6 6 0 0 1 9.5-4.9M18 11v5l2 2H8"/><path d="M10 20.5a2 2 0 0 0 4 0M3 3l18 18"/>',
  music: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l2.5 2.5M14 9l2 2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.4 3.2 7.9 7.5 9 4.3-1.1 7.5-4.6 7.5-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  play: '<path d="M7.5 5 19 12 7.5 19z"/>',
  refresh: '<path d="M20 11.5A8 8 0 1 0 17.7 17"/><path d="M20 4.5v7h-7"/>',
  snowflake: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8 20.2 7.2"/><path d="M9.2 4.5 12 6.4l2.8-1.9M9.2 19.5l2.8-1.9 2.8 1.9"/>',
  cart: '<circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/><path d="M3 4h2.3l2.3 11.5h11L21 8H6.3"/>',
  alert: '<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4.2M12 17.3v.2"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-.6a5 5 0 0 1-4.1-2.2L4.2 15a1.6 1.6 0 0 1 2.6-1.9L8 15"/>',
  external: '<path d="M14 4h6v6M20 4 10.5 13.5"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  pen: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  bot: '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4.5V8"/><circle cx="12" cy="3.8" r="1"/><path d="M9 13.2v.6M15 13.2v.6M9.5 16.5h5"/>',
  monitor: '<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M9 20h6M12 16.5V20"/>',
  tree: '<path d="M12 2.5 5.5 12h3L5 18h14l-3.5-6h3z"/><path d="M12 18v3.5"/>',
  arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
  route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>',
};

export function icon(name, size = 18, cls = "") {
  const body = P[name] ?? P.star;
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const sleighIcon = (id) => ({ snowpost: "snowflake", elfmart: "cart" })[id] ?? "gift";

/** Perforated postage stamp for a shared account ("sleigh"). */
export function stamp(sleighId, size = 52) {
  const looks = {
    snowpost: { tint: "#e8eefc", ink: "#2457c5", ico: "snowflake", text: "SNOWPOST" },
    elfmart: { tint: "#e5f3ec", ink: "#1f6b4b", ico: "cart", text: "ELFMART" },
  };
  const s = looks[sleighId] ?? { tint: "#fff4d6", ink: "#8a5a00", ico: "gift", text: "SLEIGH" };
  const w = 44;
  const h = 52;
  // scalloped (perforated) outline: small bites every 4.4px along each edge
  const r = 1.7;
  let d = `M0 0`;
  for (let x = 2.2; x < w; x += 4.4) d += ` L${x - r} 0 A${r} ${r} 0 0 0 ${x + r} 0`;
  d += ` L${w} 0`;
  for (let y = 2.2; y < h; y += 4.333) d += ` L${w} ${y - r} A${r} ${r} 0 0 0 ${w} ${y + r}`;
  d += ` L${w} ${h}`;
  for (let x = w - 2.2; x > 0; x -= 4.4) d += ` L${x + r} ${h} A${r} ${r} 0 0 0 ${x - r} ${h}`;
  d += ` L0 ${h}`;
  for (let y = h - 2.2; y > 0; y -= 4.333) d += ` L0 ${y + r} A${r} ${r} 0 0 0 0 ${y - r}`;
  d += " Z";
  const icoSvg = P[s.ico];
  return `<svg class="stamp" width="${(size * w) / h}" height="${size}" viewBox="-1 -1 ${w + 2} ${h + 2}" aria-hidden="true">
    <path d="${d}" fill="#fff" stroke="#c9d0e2" stroke-width="0.8"/>
    <rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="1.5" fill="${s.tint}" stroke="${s.ink}" stroke-width="0.9"/>
    <g transform="translate(${w / 2 - 9} 10) scale(0.75)" fill="none" stroke="${s.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icoSvg}</g>
    <text x="${w / 2}" y="${h - 14}" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="6.2" letter-spacing=".4" fill="${s.ink}">${s.text}</text>
    <text x="${w / 2}" y="${h - 7.5}" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="700" font-size="5" fill="${s.ink}" opacity=".8">NORTH POLE</text>
  </svg>`;
}

/** The red postmark Santa's deliveries get: ring, town, date and cancellation waves. */
export function postmark(iso, { fresh = false, label = "DELIVERED" } = {}) {
  const d = new Date(iso);
  const day = d.toLocaleDateString("en-US", { day: "2-digit", month: "short" }).toUpperCase();
  const time = d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
  const id = `pm${Math.random().toString(36).slice(2, 8)}`;
  inkDefs();
  return `<span class="postmark${fresh ? " fresh" : ""}" role="img" aria-label="${label} ${day} ${time}">
    <svg viewBox="0 0 150 84" aria-hidden="true" filter="url(#ss-ink)">
      <defs><path id="${id}" d="M14 42a28 28 0 1 1 56 0"/></defs>
      <circle cx="42" cy="42" r="34" fill="none" stroke="currentColor" stroke-width="3"/>
      <circle cx="42" cy="42" r="26" fill="none" stroke="currentColor" stroke-width="1.4"/>
      <text font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="9.4" letter-spacing="1.3" fill="currentColor"><textPath href="#${id}" startOffset="50%" text-anchor="middle">NORTH POLE</textPath></text>
      <text x="42" y="45" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" letter-spacing=".5" fill="currentColor">${label}</text>
      <text x="42" y="56.5" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="700" font-size="8.6" fill="currentColor">${day} ${time}</text>
      <path d="M82 28q8-5 16 0t16 0 16 0 16 0M82 40q8-5 16 0t16 0 16 0 16 0M82 52q8-5 16 0t16 0 16 0 16 0" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
    </svg></span>`;
}

/** A rubber-stamp ink texture, defined once per page and shared by every postmark. */
function inkDefs() {
  if (typeof document === "undefined" || document.getElementById("ss-ink")) return;
  const holder = document.createElement("div");
  holder.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <filter id="ss-ink" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 2.25" result="speckle"/>
      <feComposite in="SourceGraphic" in2="speckle" operator="in" result="inked"/>
      <feDisplacementMap in="inked" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G"/>
    </filter></defs></svg>`;
  document.body.appendChild(holder.firstElementChild);
}

/** The receipt's seal: a small postmark with its cancel lines; a check when no password left the vault. */
export function seal(ok = true) {
  const mark = ok ? '<path d="m15.5 22.5 4.5 4.5 9-10" stroke-width="3"/>' : '<circle cx="19" cy="25" r="4.2" stroke-width="2.4"/><path d="m22 22 7-7M26.5 18.5l2 2" stroke-width="2.4"/>';
  return `<svg class="seal-mark" viewBox="0 0 76 44" width="76" height="44" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="22" cy="22" r="19.5" stroke-width="2.6"/><circle cx="22" cy="22" r="15" stroke-width="1.2"/>${mark}
    <path d="M47 13.5q4.5-3.5 9 0t9 0 9 0M47 22q4.5-3.5 9 0t9 0 9 0M47 30.5q4.5-3.5 9 0t9 0 9 0" stroke-width="2.4"/></svg>`;
}
