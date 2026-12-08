/* =====================================================================
   Floating lines (canvas), shared by the home hero and the case heroes.
   A ribbon of lines blended between two edge curves, like the Figma
   vector. Edges drift over time, the ribbon "breathes" and each line
   shimmers slightly. The cursor gently parts the lines.

   HeroLines(canvas, host, { top, span, alpha })
     canvas  where to draw (sized from its own box)
     host    element that listens to the pointer
     top/span  which rows of the 1440 x 1024 design the canvas shows
   ===================================================================== */
window.HeroLines = function (canvas, host, opts) {
  opts = opts || {};
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ctx = canvas.getContext("2d");
  const Y0 = opts.top || 0;          // first design row shown in the canvas
  const SPAN = opts.span || 1024;    // design rows shown in the canvas
  const ALPHA = opts.alpha || 0.4;

  const DW = 1440;                  // Figma frame width
  const COUNT = 46;                 // number of lines
  const STEP = 6;                   // sample spacing (design px)
  const COLOR = "#0A1FE6";

  // Edge curves traced from the design (x, edge A y, edge B y).
  // Where A === B the lines pinch together.
  const XS = [-160, 0, 140, 280, 450, 620, 765, 880, 1000, 1200, 1440, 1600];
  const A  = [ 80, 205, 390, 518, 425, 385, 432, 330, 270, 380, 500, 560];
  const B  = [880, 750, 640, 566, 560, 610, 474, 600, 700, 850, 965, 1020];
  const PINCH = new Set([3, 6]);

  let w = 0, h = 0, dpr = 1, sx = 1, sy = 1;
  let running = false, visible = true, raf = 0;
  let tAcc = 0, last = performance.now(), boost = 0, boostT = 0;
  let introStart = null;
  const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, power: 0, tpower: 0 };

  const sampleXs = [];
  for (let x = -20; x <= DW + 20; x += STEP) sampleXs.push(x);
  const ay = new Float32Array(sampleXs.length);
  const by = new Float32Array(sampleXs.length);
  const ka = new Float32Array(XS.length);
  const kb = new Float32Array(XS.length);

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    sx = w / DW; sy = h / SPAN;
    if (!running) draw(performance.now());
  }

  // Catmull-Rom style cubic Hermite on non-uniform knots
  function interp(knotsY, out) {
    let seg = 0;
    for (let s = 0; s < sampleXs.length; s++) {
      const x = sampleXs[s];
      while (seg < XS.length - 2 && x > XS[seg + 1]) seg++;
      const x0 = XS[seg], x1 = XS[seg + 1];
      const y0 = knotsY[seg], y1 = knotsY[seg + 1];
      const m0 = seg > 0
        ? (knotsY[seg + 1] - knotsY[seg - 1]) / (XS[seg + 1] - XS[seg - 1])
        : (y1 - y0) / (x1 - x0);
      const m1 = seg + 2 < XS.length
        ? (knotsY[seg + 2] - knotsY[seg]) / (XS[seg + 2] - XS[seg])
        : (y1 - y0) / (x1 - x0);
      const dx = x1 - x0;
      const u = (x - x0) / dx, u2 = u * u, u3 = u2 * u;
      out[s] =
        (2 * u3 - 3 * u2 + 1) * y0 +
        (u3 - 2 * u2 + u) * dx * m0 +
        (-2 * u3 + 3 * u2) * y1 +
        (u3 - u2) * dx * m1;
    }
  }

  const easeOutCubic = (p) => 1 - Math.pow(1 - p, 3);

  function draw(now) {
    // time runs faster (and ripples grow) while the page is being scrolled
    boost += (boostT - boost) * 0.06;
    tAcc += (Math.min(64, now - last) / 1000) * (1 + boost * 1.6);
    last = now;
    const t = reduceMotion ? 0 : tAcc;

    // drift the edge curves
    for (let k = 0; k < XS.length; k++) {
      const common = 26 * Math.sin(t * 0.33 + k * 1.3);
      const spread = PINCH.has(k) ? 0.45 : 1;
      ka[k] = A[k] + common + 34 * spread * Math.sin(t * 0.47 + k * 2.1);
      kb[k] = B[k] + common + 34 * spread * Math.sin(t * 0.41 + k * 1.7 + 1.2);
    }
    interp(ka, ay);
    interp(kb, by);

    // smooth pointer
    mouse.x += (mouse.tx - mouse.x) * 0.08;
    mouse.y += (mouse.ty - mouse.y) * 0.08;
    mouse.power += (mouse.tpower - mouse.power) * 0.05;

    // intro "draw on" from left to right
    let reveal = 1;
    if (introStart !== null && !reduceMotion) {
      reveal = easeOutCubic(Math.min(1, (now - introStart) / 2600));
    } else if (introStart === null) {
      reveal = 0;
    }
    const maxX = -20 + reveal * (DW + 60);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = COLOR;
    ctx.globalAlpha = ALPHA;
    ctx.lineWidth = Math.max(0.7, 1.2 * Math.min(sx, 1.2));
    ctx.lineJoin = "round";

    // the cursor opens a small round window in the lines (screen px)
    const RAD = Math.max(30, 56 * Math.min(sx, sy)), PAD = RAD * 0.6;
    const mx = mouse.x * sx, my = (mouse.y - Y0) * sy;
    const lens = mouse.power > 0.01;
    if (PX.length < sampleXs.length) { PX = new Float32Array(sampleXs.length); PY = new Float32Array(sampleXs.length); }
    for (let i = 0; i < COUNT; i++) {
      const f = i / (COUNT - 1);
      const belly = Math.sin(f * Math.PI); // inner lines shimmer more
      // build the line, then bend it around a round hole at the cursor
      let n = 0, ni = 0, near = Infinity, side = 1;
      for (let s = 0; s < sampleXs.length; s++) {
        const x = sampleXs[s];
        if (x > maxX) break;
        let y = ay[s] + (by[s] - ay[s]) * f;
        y += (7 + boost * 10) * belly * Math.sin(x * 0.011 + t * 0.9 + f * 5.0);
        y += 3 * Math.sin(x * 0.027 - t * 1.3 + f * 9.0);
        PX[n] = x * sx; PY[n] = (y - Y0) * sy;
        const qx = PX[n] - mx, qy = PY[n] - my, q = qx * qx + qy * qy;
        if (q < near) { near = q; ni = n; }
        n++;
      }
      // local frame of the line at its closest point: tangent (tx,ty), normal (-ty,tx)
      let tx = 1, ty = 0;
      if (lens && n > 2) {
        const i0 = Math.max(0, ni - 2), i1 = Math.min(n - 1, ni + 2);
        tx = PX[i1] - PX[i0]; ty = PY[i1] - PY[i0];
        const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
        side = (-(PX[ni] - mx) * ty + (PY[ni] - my) * tx) >= 0 ? 1 : -1;
      }
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        let px = PX[k], py = PY[k];
        if (lens) {
          const rx = px - mx, ry = py - my;
          const u = rx * tx + ry * ty, Ho2 = (RAD + PAD) * (RAD + PAD) - u * u;
          if (Ho2 > 0) {
            const Ho = Math.sqrt(Ho2), H = Math.sqrt(Math.max(0, RAD * RAD - u * u));
            const a = side * (-rx * ty + ry * tx);
            if (a < Ho) {
              const push = (H + Math.max(0, a) * (Ho - H) / Ho - a) * side * mouse.power;
              px += -ty * push; py += tx * push;
            }
          }
        }
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }

  let PX = new Float32Array(0), PY = new Float32Array(0);

  function loop(now) {
    draw(now);
    raf = running ? requestAnimationFrame(loop) : 0;
  }
  function play() {
    if (reduceMotion || running || !visible) return;
    running = true;
    raf = requestAnimationFrame(loop);
  }
  function pause() {
    running = false;
    cancelAnimationFrame(raf);
  }

  // pointer -> design coordinates
  host.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / sx;
    mouse.ty = (e.clientY - r.top) / sy + Y0;
    if (mouse.x < -999) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
    mouse.tpower = 1;
  });
  host.addEventListener("pointerleave", () => (mouse.tpower = 0));

  // drawn only while the hero is actually on screen (not covered by later sections)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? play() : pause();
  }).observe(canvas);
  let covered = false;
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
  window.addEventListener("resize", resize);
  resize();

  return {
    setBoost(v) { boostT = v; },
    setCovered(c) {
      if (c === covered) return;
      covered = c;
      visible = !c;
      c ? pause() : play();
    },
    startIntro() {
      introStart = performance.now();
      if (reduceMotion) draw(introStart);
      else play();
    },
  };
};
