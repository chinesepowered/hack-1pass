// Secret Santa's sound kit: sleigh bells, chimes and a music-box carol medley.
// Everything is synthesized with WebAudio (no audio files, no licensing questions). The same
// functions render offline (OfflineAudioContext) to make the sound track for the demo video.
// Carols: "Jingle Bells" (Pierpont, 1857) and "We Wish You a Merry Christmas" (traditional),
// both in the public domain.

import { icon } from "./icons.js";

const LS_SFX = "ss-sfx";
const LS_MUSIC = "ss-music";
let ctx = null;
let musicGain = null;
let musicTimer = null;

export const prefs = {
  sfx: typeof localStorage !== "undefined" ? localStorage.getItem(LS_SFX) !== "off" : true,
  music: typeof localStorage !== "undefined" ? localStorage.getItem(LS_MUSIC) === "on" : false,
};

function live() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

// ── instruments ──

/** A struck bell: inharmonic partials with a long ring. */
export function bell(c, dest, t, freq, { gain = 0.2, decay = 1.4, bright = 1 } = {}) {
  for (const [ratio, amp] of [[1, 1], [2.76, 0.45 * bright], [5.4, 0.2 * bright], [8.93, 0.08 * bright]]) {
    const o = c.createOscillator();
    o.type = "sine";
    o.frequency.value = freq * ratio;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain * amp, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay / Math.sqrt(ratio));
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + decay + 0.05);
  }
}

let noiseBuffer = null;
function noise(c) {
  if (noiseBuffer && noiseBuffer.sampleRate === c.sampleRate) return noiseBuffer;
  const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.25), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noiseBuffer = b;
  return b;
}

/** Sleigh bells: a quick shower of tiny metallic jingles. */
export function sleighBells(c, dest, t, { hits = 9, spread = 0.7, gain = 0.16 } = {}) {
  for (let i = 0; i < hits; i++) {
    const tt = t + (i / hits) * spread + Math.random() * 0.025;
    const g = gain * (0.55 + Math.random() * 0.5) * (1 - i / (hits * 1.7));
    for (const f of [2750, 4150, 5700, 7350]) {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = f * (0.96 + Math.random() * 0.08);
      const gg = c.createGain();
      gg.gain.setValueAtTime(0.0001, tt);
      gg.gain.linearRampToValueAtTime(g * 0.32, tt + 0.002);
      gg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.1 + Math.random() * 0.1);
      o.connect(gg).connect(dest);
      o.start(tt);
      o.stop(tt + 0.25);
    }
    const n = c.createBufferSource();
    n.buffer = noise(c);
    const hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 6500;
    const ng = c.createGain();
    ng.gain.setValueAtTime(g * 0.45, tt);
    ng.gain.exponentialRampToValueAtTime(0.0001, tt + 0.05);
    n.connect(hp).connect(ng).connect(dest);
    n.start(tt);
    n.stop(tt + 0.07);
  }
}

/** A music-box tine. */
function tine(c, dest, t, f, beats, beat, vel = 0.11) {
  const ring = Math.min(2.4, 0.7 + beats * beat * 0.9);
  for (const [r, a] of [[1, 1], [2, 0.3], [3.01, 0.11], [4.2, 0.05]]) {
    const o = c.createOscillator();
    o.type = "sine";
    o.frequency.value = f * r;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel * a, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ring / Math.sqrt(r));
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + ring + 0.05);
  }
}

function bass(c, dest, t, f, len) {
  const o = c.createOscillator();
  o.type = "triangle";
  o.frequency.value = f;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.065, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len * 0.95);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + len);
}

// ── sound effects ──

export const SFX = {
  /** Santa delivered: sleigh bells + a bright bell. */
  jingle(c, d, t) {
    sleighBells(c, d, t);
    bell(c, d, t + 0.04, 1318.5, { gain: 0.1, decay: 1.5 });
    bell(c, d, t + 0.2, 1760, { gain: 0.09, decay: 1.6 });
  },
  /** Needs your OK: a doorbell "ding-dong". */
  chime(c, d, t) {
    bell(c, d, t, 1318.5, { gain: 0.2, decay: 1.6 });
    bell(c, d, t + 0.34, 1046.5, { gain: 0.2, decay: 2.1 });
  },
  /** You asked: a soft pop with a tiny jingle. */
  pop(c, d, t) {
    const o = c.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(990, t + 0.07);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g).connect(d);
    o.start(t);
    o.stop(t + 0.15);
    sleighBells(c, d, t + 0.03, { hits: 3, spread: 0.12, gain: 0.07 });
  },
  /** Blocked or refused: a gentle "uh-oh". */
  nope(c, d, t) {
    [392, 311.13].forEach((f, i) => {
      const s = t + i * 0.17;
      const o = c.createOscillator();
      o.type = "triangle";
      o.frequency.value = f;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.15, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.32);
      o.connect(g).connect(d);
      o.start(s);
      o.stop(s + 0.35);
    });
  },
  /** The reindeer fly past: a sleigh-ride shimmer that swells and fades. */
  sleigh(c, d, t) {
    const beats = 18;
    for (let i = 0; i < beats; i++) {
      const x = i / (beats - 1);
      const swell = Math.sin(Math.PI * x) * 0.9 + 0.1;
      sleighBells(c, d, t + i * 0.19, { hits: 4, spread: 0.12, gain: 0.11 * swell });
    }
    bell(c, d, t + 1.6, 1568, { gain: 0.06, decay: 1.8, bright: 0.5 });
  },
  /** Santa's postmark hits the envelope: a soft rubber-stamp thump and a paper slap. */
  stamp(c, d, t) {
    const o = c.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.09);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.42, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g).connect(d);
    o.start(t);
    o.stop(t + 0.18);
    const n = c.createBufferSource();
    n.buffer = noise(c);
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1400;
    bp.Q.value = 0.8;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(0.22, t + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    n.connect(bp).connect(ng).connect(d);
    n.start(t);
    n.stop(t + 0.08);
  },
  /** A spare key appears: a magic sparkle. */
  sparkle(c, d, t) {
    [2093, 2637, 3136, 4186].forEach((f, i) => bell(c, d, t + i * 0.075, f, { gain: 0.08, decay: 1.1, bright: 0.6 }));
    sleighBells(c, d, t + 0.1, { hits: 5, spread: 0.4, gain: 0.06 });
  },
};

export function play(name) {
  if (!prefs.sfx || !SFX[name]) return;
  try {
    const c = live();
    const g = c.createGain();
    g.gain.value = 0.85;
    g.connect(c.destination);
    SFX[name](c, g, c.currentTime + 0.01);
  } catch {
    /* audio not available */
  }
}

// ── carols ──

const HZ = { G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196, A3: 220 };
const JINGLE_BELLS = "E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:0.5 E5:4 F5:1 F5:1 F5:1.5 F5:0.5 F5:1 E5:1 E5:1 E5:0.5 E5:0.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:0.5 E5:4 F5:1 F5:1 F5:1.5 F5:0.5 F5:1 E5:1 E5:1 E5:0.5 E5:0.5 G5:1 G5:1 F5:1 D5:1 C5:4";
const JINGLE_BASS = "C3 C3 C3 C3 F3 C3 G3 C3 C3 C3 C3 C3 F3 C3 G3 C3";
const WE_WISH = "G4:1 C5:1 C5:0.5 D5:0.5 C5:0.5 B4:0.5 A4:1 A4:1 A4:1 D5:1 D5:0.5 E5:0.5 D5:0.5 C5:0.5 B4:1 G4:1 G4:1 E5:1 E5:0.5 F5:0.5 E5:0.5 D5:0.5 C5:1 A4:1 G4:0.5 G4:0.5 A4:1 D5:1 B4:1 C5:3";
const WE_WISH_BASS = "C3 F3 D3 G3 E3 A3 G3 C3";

const parse = (s) => s.split(" ").map((x) => x.split(":")).map(([n, b]) => [HZ[n], Number(b)]);

function melody(c, d, t, notes, beat) {
  let at = t;
  for (const [f, beats] of notes) {
    tine(c, d, at, f, beats, beat);
    at += beats * beat;
  }
  return at;
}

/** Schedules one pass of the medley; returns its length in seconds. */
export function carols(c, dest, t0) {
  const jb = 60 / 138; // Jingle Bells, bright
  let t = t0;
  JINGLE_BASS.split(" ").forEach((n, i) => bass(c, dest, t + i * 4 * jb, HZ[n], 4 * jb));
  for (let i = 0; i < 16 * 4; i += 2) sleighBells(c, dest, t + (i + 1) * jb, { hits: 3, spread: 0.1, gain: 0.035 });
  t = melody(c, dest, t, parse(JINGLE_BELLS), jb);
  t += 2 * jb;
  const ww = 60 / 126; // We Wish You a Merry Christmas, waltz time (pickup + 8 bars)
  WE_WISH_BASS.split(" ").forEach((n, i) => bass(c, dest, t + (1 + i * 3) * ww, HZ[n], 3 * ww));
  t = melody(c, dest, t, parse(WE_WISH), ww);
  return t + 2 * ww - t0;
}

export function startMusic() {
  try {
    const c = live();
    stopMusic();
    musicGain = c.createGain();
    musicGain.gain.value = 0.32;
    musicGain.connect(c.destination);
    const loop = () => {
      const len = carols(c, musicGain, c.currentTime + 0.1);
      musicTimer = setTimeout(loop, (len - 0.15) * 1000);
    };
    loop();
  } catch {
    /* audio not available */
  }
}

export function stopMusic() {
  clearTimeout(musicTimer);
  if (musicGain && ctx) {
    const g = musicGain;
    g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
    setTimeout(() => g.disconnect(), 800);
  }
  musicGain = null;
}

/** Wires the header toggles: sleigh bells (sound effects) and music-box carols. */
export function soundControls(container) {
  if (!container) return;
  container.innerHTML = `<button class="btn sm tog" data-tog="sfx" title="Sleigh bells and chimes"></button>
    <button class="btn sm tog" data-tog="music" title="Music-box carols"></button>`;
  const paint = () => {
    const sfx = container.querySelector('[data-tog="sfx"]');
    const music = container.querySelector('[data-tog="music"]');
    sfx.innerHTML = `${icon(prefs.sfx ? "bell" : "bellOff", 15)}<span class="lbl">Bells ${prefs.sfx ? "on" : "off"}</span>`;
    music.innerHTML = `${icon("music", 15)}<span class="lbl">Carols ${prefs.music ? "on" : "off"}</span>`;
    sfx.setAttribute("aria-pressed", String(prefs.sfx));
    music.setAttribute("aria-pressed", String(prefs.music));
  };
  container.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tog]");
    if (!b) return;
    const k = b.dataset.tog;
    prefs[k] = !prefs[k];
    localStorage.setItem(k === "sfx" ? LS_SFX : LS_MUSIC, prefs[k] ? "on" : "off");
    if (k === "music") prefs.music ? startMusic() : stopMusic();
    if (k === "sfx" && prefs.sfx) play("jingle");
    paint();
  });
  // Browsers only allow audio after a click; resume carols on the first interaction if they were on.
  if (prefs.music) addEventListener("pointerdown", () => prefs.music && !musicGain && startMusic(), { once: true });
  paint();
}

/** Offline render to a WAV (used by the video tooling). */
export async function renderWav(seconds, schedule, { sampleRate = 44100, channels = 2 } = {}) {
  const oc = new OfflineAudioContext(channels, Math.ceil(seconds * sampleRate), sampleRate);
  schedule(oc, oc.destination);
  const buf = await oc.startRendering();
  const ch = Array.from({ length: channels }, (_, i) => buf.getChannelData(i));
  const n = buf.length;
  const bytes = n * channels * 2;
  const out = new DataView(new ArrayBuffer(44 + bytes));
  const w = (o, s) => [...s].forEach((c2, i) => out.setUint8(o + i, c2.charCodeAt(0)));
  w(0, "RIFF"); out.setUint32(4, 36 + bytes, true); w(8, "WAVE"); w(12, "fmt ");
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, channels, true);
  out.setUint32(24, sampleRate, true); out.setUint32(28, sampleRate * channels * 2, true); out.setUint16(32, channels * 2, true); out.setUint16(34, 16, true);
  w(36, "data"); out.setUint32(40, bytes, true);
  let o = 44;
  for (let i = 0; i < n; i++) for (const c of ch) { out.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 0x7fff, true); o += 2; }
  return new Uint8Array(out.buffer);
}
