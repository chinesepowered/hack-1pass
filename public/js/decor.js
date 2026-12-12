// The one bit of theatre on every page: when Santa delivers, his sleigh crosses the top bar once.
// Pages call decorate() once; anything can then call window.secretSantaFlyover(seconds).

export function decorate({ every = 0, first = 2500, flyTime = 6 } = {}) {
  const f = document.createElement("div");
  f.className = "flyover";
  f.setAttribute("aria-hidden", "true");
  f.innerHTML = `<img src="/assets/img/sleigh-team.svg" alt="">`;
  document.body.appendChild(f);
  const go = (seconds = flyTime) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
  window.secretSantaFlyover = go; // the video recorder and the delivery handler use this
  return go;
}
