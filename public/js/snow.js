// Gentle snowfall behind the UI. Pauses when hidden; off when reduced motion is requested.
const canvas = document.getElementById("snow");
if (canvas && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  let flakes = [];
  const density = Number(canvas.dataset.density || 70);
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = Array.from({ length: Math.round((density * w) / 1400) + 20 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.6 + Math.random() * 1.9,
      s: 0.25 + Math.random() * 0.7,
      d: Math.random() * Math.PI * 2,
      o: 0.25 + Math.random() * 0.55,
    }));
  };
  resize();
  addEventListener("resize", resize);
  const tick = () => {
    if (!document.hidden) {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s;
        f.d += 0.01;
        f.x += Math.sin(f.d) * 0.3;
        if (f.y > h + 4) {
          f.y = -4;
          f.x = Math.random() * w;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.o})`;
        ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
