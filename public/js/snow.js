// Falling snow: soft dots plus slowly turning six-armed snowflakes. Pauses when the tab is hidden.
const canvas = document.getElementById("snow");
if (canvas && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  let flakes = [];
  const density = Number(canvas.dataset.density || 90);
  const make = (y) => {
    const crystal = Math.random() < 0.28;
    return {
      x: Math.random() * w,
      y: y ?? Math.random() * h,
      r: crystal ? 4 + Math.random() * 7 : 1 + Math.random() * 2.6,
      s: 0.35 + Math.random() * 0.9,
      d: Math.random() * Math.PI * 2,
      a: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.02,
      o: 0.45 + Math.random() * 0.5,
      crystal,
    };
  };
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = Array.from({ length: Math.round((density * w) / 1400) + 24 }, () => make());
  };
  const crystal = (f) => {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.a);
    ctx.strokeStyle = `rgba(255,255,255,${f.o})`;
    ctx.lineWidth = Math.max(1, f.r / 5);
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -f.r);
      ctx.moveTo(0, -f.r * 0.55);
      ctx.lineTo(f.r * 0.28, -f.r * 0.78);
      ctx.moveTo(0, -f.r * 0.55);
      ctx.lineTo(-f.r * 0.28, -f.r * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  };
  resize();
  addEventListener("resize", resize);
  const tick = () => {
    if (!document.hidden) {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s;
        f.d += 0.012;
        f.x += Math.sin(f.d) * 0.4;
        f.a += f.spin;
        if (f.y > h + 12) Object.assign(f, make(-12));
        if (f.crystal) crystal(f);
        else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${f.o})`;
          ctx.fill();
        }
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
