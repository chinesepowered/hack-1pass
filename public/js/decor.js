// Festive extras for every page: glass ornaments, a snowdrift with pines and presents, and a
// reindeer team pulling Capy Claus across the sky. Skipped inside embedded frames.

export function decorate({ flyover = true, ornaments = true, drift = true, every = 40000, first = 2500, flyTime = 15 } = {}) {
  if (document.body.classList.contains("embed")) return;
  if (drift) {
    const d = document.createElement("div");
    d.className = "drift";
    document.body.appendChild(d);
  }
  const bar = document.querySelector(".topbar");
  if (ornaments && bar) {
    const o = document.createElement("div");
    o.className = "ornaments";
    o.innerHTML = ["gold", "green", "white"].map((c) => `<img class="ornament" src="/assets/img/ornament-${c}.svg" alt="">`).join("");
    bar.appendChild(o);
  }
  if (flyover) {
    const f = document.createElement("div");
    f.className = "flyover";
    f.innerHTML = `<img src="/assets/img/sleigh-team.svg" alt="">`;
    document.body.appendChild(f);
    const go = (seconds = flyTime) => {
      f.classList.remove("go");
      void f.offsetWidth; // restart the animation
      f.style.setProperty("--fly-time", `${seconds}s`);
      f.classList.add("go");
    };
    if (every > 0) {
      setTimeout(() => {
        go();
        setInterval(go, every);
      }, first);
    }
    window.secretSantaFlyover = go; // the video recorder cues flyovers with this
  }
}
