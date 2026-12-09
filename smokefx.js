/* =====================================================================
   Smoke transition between the home page and the Clean Break case.
   Leaving: smoke rolls up from the bottom of the screen, the page blurs
   behind it and the smoke thickens into a deep green haze.
   Arriving: the haze clears, the smoke drifts away and the new page
   comes into focus through it.
   ===================================================================== */
(() => {
  "use strict";
  const KEY = "ld-smoke";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap) { root.classList.remove("sfx-arrive"); sessionStorage.removeItem(KEY); return; }

  const page = location.pathname.split("/").pop() || "index.html";
  const onHome = page === "index.html" || page === "";
  const onCb = page === "clean-break.html";
  const ROUTES = {
    out: { kicker: "( TAKE A DEEP BREATH )", title: "CLEAN BREAK", sub: "DAY 1 · SMOKE-FREE" },
    home: { kicker: "( BACK TO FRESH AIR )", title: "LIZA DUNAIEVSKA", sub: "ALL WORKS" },
  };
  const BASE = "#062a25";
  const kill = (n) => n && n.parentNode && n.parentNode.removeChild(n);

  /* ---------- smoke puff textures: lumpy, soft, two tints ---------- */
  const puff = (rgb) => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    for (let i = 0; i < 9; i++) {
      const x = 128 + (Math.random() - 0.5) * 90, y = 128 + (Math.random() - 0.5) * 90, r = 50 + Math.random() * 70;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${rgb},0.55)`);
      gr.addColorStop(0.5, `rgba(${rgb},0.22)`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
    }
    return c;
  };

  function build(route) {
    const fx = document.createElement("div");
    fx.className = "sfx";
    fx.innerHTML = `<i class="sfx__base"></i><canvas class="sfx__cv"></canvas><i class="sfx__glow"></i>
      <div class="sfx__label"><p class="sfx__kicker">${route.kicker}</p><p class="sfx__title">${[...route.title].map((ch) => (ch === " " ? "<span>&nbsp;</span>" : `<span>${ch}</span>`)).join("")}</p><p class="sfx__sub"><i></i>${route.sub}<i></i></p></div>`;
    document.body.appendChild(fx);
    const cv = fx.querySelector("canvas");
    const W = window.innerWidth, H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext("2d");
    g.scale(dpr, dpr);
    const tex = [puff("150,196,184"), puff("118,166,154"), puff("143,240,214")];
    const M = Math.min(W, H);
    const parts = [];
    const add = (o) => parts.push(Object.assign({
      x: Math.random() * W, y: H + M * 0.2, r: M * (0.12 + Math.random() * 0.14), gr: 1.5 + Math.random() * 1.6,
      vx: (Math.random() - 0.5) * W * 0.06, vy: -H * (0.35 + Math.random() * 0.45), rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.9,
      a: 0.4 + Math.random() * 0.4, age: 0, life: 2.2 + Math.random() * 1.6, t: tex[Math.random() < 0.1 ? 2 : (Math.random() * 2) | 0], ph: Math.random() * 6.28,
    }, o));
    const state = { emit: 0, fade: 1 };
    let last = performance.now(), raf = 0;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const n = Math.round(state.emit * dt * 60);
      for (let i = 0; i < n; i++) add();
      g.clearRect(0, 0, W, H);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.age += dt;
        if (p.age > p.life) { parts.splice(i, 1); continue; }
        const k = p.age / p.life;
        p.x += (p.vx + Math.sin(p.ph + p.age * 1.7) * M * 0.05) * dt;
        p.y += p.vy * dt;
        p.vy *= 1 - 0.35 * dt;
        p.rot += p.vr * dt;
        const r = p.r * (1 + p.gr * k);
        const al = p.a * Math.min(1, k * 5) * (1 - k * k) * state.fade;
        if (al <= 0.002) continue;
        g.globalAlpha = al;
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
        g.drawImage(p.t, -r, -r, r * 2, r * 2);
        g.restore();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const stop = () => cancelAnimationFrame(raf);
    // fill the screen with smoke already rolling (arrival starts covered)
    const seed = (count) => {
      for (let i = 0; i < count; i++) add({ y: Math.random() * H * 1.2, age: Math.random() * 1.2, life: 2.4 + Math.random() * 1.6 });
    };
    return { fx, state, stop, seed, W, H };
  }

  const blurTargets = () => [...document.querySelectorAll("main, header, footer, .topbar")];

  /* ---------- leaving ---------- */
  function leave(href, key) {
    if (document.querySelector(".sfx")) return;
    sessionStorage.setItem(KEY, JSON.stringify({ r: key, t: Date.now() }));
    if (key === "home") sessionStorage.setItem("ld-seen", "1");
    const s = build(ROUTES[key]);
    const chars = s.fx.querySelectorAll(".sfx__title span");
    gsap.set(chars, { autoAlpha: 0, filter: "blur(18px)", y: 30 });
    gsap.set(s.fx.querySelectorAll(".sfx__kicker, .sfx__sub"), { autoAlpha: 0 });
    gsap.set(s.fx.querySelector(".sfx__base"), { autoAlpha: 0 });
    gsap.timeline({ onComplete: () => { window.location.href = href; } })
      .to(s.state, { emit: 7, duration: 0.5, ease: "power2.out" }, 0)
      .to(blurTargets(), { filter: "blur(14px)", duration: 1.2, ease: "power2.in" }, 0.1)
      .fromTo(s.fx.querySelector(".sfx__glow"), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 1.4, ease: "power2.out" }, 0.2)
      .to(s.fx.querySelector(".sfx__base"), { autoAlpha: 1, duration: 0.9, ease: "power2.in" }, 0.55)
      .to(s.fx.querySelector(".sfx__kicker"), { autoAlpha: 1, duration: 0.6 }, 1.0)
      .to(chars, { autoAlpha: 1, filter: "blur(0px)", y: 0, duration: 0.9, stagger: { each: 0.04, from: "center" }, ease: "power3.out" }, 1.05)
      .to(s.fx.querySelector(".sfx__sub"), { autoAlpha: 1, duration: 0.6 }, 1.4)
      .to(s.state, { emit: 2, duration: 0.6 }, 1.2)
      .to({}, { duration: 0.2 })
      .timeScale(1.7);
  }

  /* ---------- arriving ---------- */
  function arrive(info) {
    const s = build(ROUTES[info.r]);
    root.classList.remove("sfx-arrive");
    s.seed(90);
    s.state.emit = 2;
    const targets = blurTargets();
    gsap.set(targets, { filter: "blur(16px)" });
    const chars = s.fx.querySelectorAll(".sfx__title span");
    gsap.timeline({
      delay: 0.15,
      onComplete: () => { s.stop(); kill(s.fx); gsap.set(targets, { clearProps: "filter" }); },
    })
      .to(s.fx.querySelectorAll(".sfx__kicker, .sfx__sub"), { autoAlpha: 0, y: -10, duration: 0.5, ease: "power2.in" }, 0)
      .to(chars, { autoAlpha: 0, filter: "blur(16px)", y: -40, scale: 1.2, duration: 0.9, stagger: { each: 0.035, from: "center" }, ease: "power2.in" }, 0)
      .to(s.state, { emit: 0, duration: 0.6 }, 0.3)
      .to(s.fx.querySelector(".sfx__base"), { autoAlpha: 0, duration: 1.5, ease: "power2.inOut" }, 0.45)
      .to(s.fx.querySelector(".sfx__glow"), { autoAlpha: 0, scale: 1.4, duration: 1.2 }, 0.35)
      .to(targets, { filter: "blur(0px)", duration: 1.7, ease: "power2.out" }, 0.6)
      .to(s.state, { fade: 0, duration: 1.5, ease: "power2.in" }, 1.0)
      .timeScale(1.7);
  }

  const stored = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  let info = null;
  try { info = stored && JSON.parse(stored); } catch (e) { info = null; }
  if (info && Date.now() - info.t < 15000 && ROUTES[info.r] && ((info.r === "out" && onCb) || (info.r === "home" && onHome))) arrive(info);
  else root.classList.remove("sfx-arrive");

  window.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank") return;
    const href = a.getAttribute("href");
    const file = href.split("#")[0];
    let key = null;
    if (onHome && file === "clean-break.html") key = "out";
    else if (onCb && (file === "index.html" || file === "./" || file === "/")) key = "home";
    if (!key || window.Wipe) return; // the line wipe handles every page change
    e.preventDefault();
    e.stopImmediatePropagation();
    leave(href, key);
  }, true);

  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.querySelectorAll(".sfx").forEach(kill);
    gsap.set(blurTargets(), { clearProps: "filter" });
    root.classList.remove("sfx-arrive");
  });
})();
