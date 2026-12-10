/* =====================================================================
   Page transition: soft light clouds.
   Leaving: pale clouds billow up from the bottom, the page softly blurs
   and a milky haze settles over it. Arriving: the haze thins, the clouds
   drift up and away and the page comes back into focus. No caption.
   window.Wipe.cover()  → Promise   clouds in, page hidden
   window.Wipe.reveal() → Promise   clouds out, page shown
   window.Wipe.set()                hidden instantly
   window.Wipe.clear()              shown instantly (bfcache)
   ===================================================================== */
(() => {
  "use strict";
  let el, soft, haze, cv, g, W = 0, H = 0, M = 0, raf = 0, last = 0, tex = null;
  const parts = [];
  const st = { emit: 0, fade: 1, drift: 1 };

  /* ---------- cloud puff textures: lumpy, soft, light tints ---------- */
  const puff = (rgb, shade) => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x2 = c.getContext("2d");
    const lumps = [];
    for (let i = 0; i < 9; i++) lumps.push([128 + (Math.random() - 0.5) * 110, 132 + (Math.random() - 0.5) * 60, 34 + Math.random() * 52]);
    const blob = (dx, dy, col, a0, a1) => lumps.forEach(([x, y, r]) => {
      const gr = x2.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      gr.addColorStop(0, `rgba(${col},${a0})`);
      gr.addColorStop(0.55, `rgba(${col},${a1})`);
      gr.addColorStop(0.8, `rgba(${col},${a1 * 0.35})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      x2.fillStyle = gr;
      x2.fillRect(0, 0, 256, 256);
    });
    blob(0, 16, shade, 0.7, 0.4);   // soft lavender underside gives the puff volume
    blob(0, -6, rgb, 0.95, 0.7);   // bright top
    return c;
  };

  function size() {
    W = window.innerWidth; H = window.innerHeight; M = Math.min(W, H);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = W * dpr; cv.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function build() {
    if (el) { if (W !== window.innerWidth || H !== window.innerHeight) size(); return; }
    el = document.createElement("div");
    el.className = "wipe";
    el.setAttribute("aria-hidden", "true");
    haze = document.createElement("i");
    haze.className = "wipe__haze";
    soft = document.createElement("i");
    soft.className = "wipe__soft";
    cv = document.createElement("canvas");
    cv.className = "wipe__cv";
    el.append(soft, haze, cv);
    document.body.appendChild(el);
    g = cv.getContext("2d");
    tex = [puff("255,255,255", "176,184,232"), puff("255,255,255", "190,182,232"), puff("250,250,255", "170,182,238"), puff("255,253,255", "198,188,236")];
    size();
  }

  const add = (o) => parts.push(Object.assign({
    x: Math.random() * W, y: H + M * 0.25, r: M * (0.2 + Math.random() * 0.2), gr: 0.8 + Math.random() * 1.1,
    vx: (Math.random() - 0.5) * W * 0.05, vy: -H * (0.65 + Math.random() * 0.55), rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.5,
    a: 0.75 + Math.random() * 0.25, age: 0, life: 1.6 + Math.random() * 1.0, t: tex[(Math.random() * tex.length) | 0], ph: Math.random() * 6.28,
  }, o));

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const n = Math.round(st.emit * dt * 60);
    for (let i = 0; i < n; i++) add();
    g.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      if (p.age > p.life) { parts.splice(i, 1); continue; }
      const k = p.age / p.life;
      p.x += (p.vx + Math.sin(p.ph + p.age * 1.3) * M * 0.04) * dt;
      p.y += p.vy * st.drift * dt;
      p.vy *= 1 - 0.4 * dt;
      p.rot += p.vr * dt;
      const r = p.r * (1 + p.gr * k);
      const e = Math.min(1, k * 2.5), al = p.a * e * e * (3 - 2 * e) * (1 - k * k) * st.fade;
      if (al <= 0.003) continue;
      g.globalAlpha = al;
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      g.drawImage(p.t, -r, -r, r * 2, r * 2);
      g.restore();
    }
    raf = requestAnimationFrame(frame);
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; parts.length = 0; if (g) g.clearRect(0, 0, W, H); };

  // clouds already spread over the whole screen
  const seed = (count) => {
    for (let i = 0; i < count; i++) add({ y: Math.random() * H * 1.15, age: Math.random() * 0.8, life: 1.6 + Math.random() * 1.0, vy: -H * (0.2 + Math.random() * 0.25) });
  };

  const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function set() {
    build();
    gsap.killTweensOf([soft, haze, st]);
    el.classList.add("is-on");
    gsap.set([soft, haze], { autoAlpha: 1 });
    st.fade = 1; st.drift = 1;
  }

  function clear() {
    if (!el) return;
    gsap.killTweensOf([soft, haze, st]);
    stop();
    el.classList.remove("is-on");
  }

  function cover() {
    build();
    gsap.killTweensOf([soft, haze, st]);
    el.classList.add("is-on");
    if (reduce()) { set(); return Promise.resolve(); }
    st.fade = 1; st.drift = 1; st.emit = 0;
    gsap.set([soft, haze], { autoAlpha: 0 });
    for (let i = 0; i < 14; i++) add({ y: H * (0.75 + Math.random() * 0.5), age: 0.25 });
    run();
    return new Promise((res) =>
      gsap.timeline({ onComplete: res })
        .to(st, { emit: 6, duration: 0.35, ease: "sine.inOut" }, 0)
        .to(soft, { autoAlpha: 1, duration: 0.6, ease: "sine.inOut" }, 0.05)
        .to(haze, { autoAlpha: 1, duration: 0.5, ease: "sine.inOut" }, 0.25)
        .to(st, { emit: 3, duration: 0.3, ease: "sine.inOut" }, 0.45)
    );
  }

  function reveal(fresh) {
    build();
    gsap.killTweensOf([soft, haze, st]);
    if (reduce()) { clear(); return Promise.resolve(); }
    el.classList.add("is-on");
    gsap.set([soft, haze], { autoAlpha: 1 });
    st.fade = 1; st.drift = 1; st.emit = 1.5;
    if (fresh || !parts.length) seed(46);
    run();
    return new Promise((res) =>
      gsap.timeline({ onComplete: () => { clear(); res(); } })
        .to(st, { emit: 0, duration: 0.4, ease: "sine.inOut" }, 0)
        .to(haze, { autoAlpha: 0, duration: 0.6, ease: "sine.inOut" }, 0.05)
        .to(soft, { autoAlpha: 0, duration: 0.75, ease: "sine.inOut" }, 0.1)
        .to(st, { drift: 2, duration: 0.7, ease: "sine.inOut" }, 0.1)
        .to(st, { fade: 0, duration: 0.7, ease: "sine.inOut" }, 0.4)
    );
  }

  // remember that the next page should open by clearing the clouds
  const mark = () => { try { sessionStorage.setItem("ld-wipe", String(Date.now())); } catch (e) {} };
  const arrived = () => {
    try {
      const t = +sessionStorage.getItem("ld-wipe");
      sessionStorage.removeItem("ld-wipe");
      return t && Date.now() - t < 15000;
    } catch (e) { return false; }
  };

  window.Wipe = { cover, reveal, set, clear, mark, arrived };
})();
