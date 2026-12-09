/* =====================================================================
   Page transition: thin blue lines draw across a soft paper veil,
   then wipe away. Short (≈0.7 s each way), no caption.
   window.Wipe.cover() → Promise   lines in, page hidden
   window.Wipe.reveal() → Promise  lines out, page shown
   window.Wipe.set()               hidden instantly (arrival)
   window.Wipe.clear()             shown instantly (bfcache)
   ===================================================================== */
(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const N = 18;
  let el, bg, svg, paths, size = "";

  // lines in real pixels, so the stroke and the dash stay true at any window size
  function layout() {
    const W = window.innerWidth, H = window.innerHeight;
    if (size === W + "x" + H) return;
    size = W + "x" + H;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const top = H * 0.06, span = H * 0.88, step = Math.max(16, W / 60);
    paths.forEach((p, i) => {
      const y = top + (i * span) / (N - 1);
      const amp = H * (0.026 + (i % 4) * 0.009);
      const ph = i * 0.55;
      let d = "";
      for (let x = -40; x <= W + 40; x += step) {
        const u = x / W;
        const yy = y + amp * Math.sin(u * Math.PI * 2.2 + ph) + H * 0.014 * Math.sin(u * Math.PI * 5 + ph * 2);
        d += (d ? " L" : "M") + x.toFixed(0) + " " + yy.toFixed(1);
      }
      p.setAttribute("d", d);
    });
  }

  function build() {
    if (el) { layout(); return; }
    el = document.createElement("div");
    el.className = "wipe";
    el.setAttribute("aria-hidden", "true");
    bg = document.createElement("i");
    bg.className = "wipe__bg";
    el.appendChild(bg);
    svg = document.createElementNS(NS, "svg");
    paths = [];
    for (let i = 0; i < N; i++) {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("pathLength", "1");
      svg.appendChild(p);
      paths.push(p);
    }
    el.appendChild(svg);
    document.body.appendChild(el);
    layout();
  }

  const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // lines nearest the middle lead, the edges follow
  const order = (i) => Math.abs(i - (N - 1) / 2) / ((N - 1) / 2);

  function set() {
    build();
    el.classList.add("is-on");
    gsap.set(bg, { autoAlpha: 1 });
    gsap.set(paths, { strokeDashoffset: 0, autoAlpha: 1 });
  }

  function clear() {
    if (!el) return;
    gsap.killTweensOf([bg, ...paths]);
    el.classList.remove("is-on");
  }

  function cover() {
    build();
    gsap.killTweensOf([bg, ...paths]);
    el.classList.add("is-on");
    if (reduce()) { set(); return Promise.resolve(); }
    gsap.set(paths, { strokeDashoffset: 1, autoAlpha: 1 });
    gsap.set(bg, { autoAlpha: 0 });
    return new Promise((res) =>
      gsap.timeline({ onComplete: res })
        .to(paths, { strokeDashoffset: 0, duration: 0.55, ease: "power3.inOut", stagger: (i) => order(i) * 0.18 }, 0)
        .to(bg, { autoAlpha: 1, duration: 0.45, ease: "power2.inOut" }, 0.15)
    );
  }

  function reveal(fadeIn) {
    build();
    gsap.killTweensOf([bg, ...paths]);
    if (reduce()) { clear(); return Promise.resolve(); }
    el.classList.add("is-on");
    gsap.set(bg, { autoAlpha: 1 });
    gsap.set(paths, { strokeDashoffset: 0, autoAlpha: fadeIn ? 0 : 1 });
    const tl = gsap.timeline({ onComplete: clear });
    if (fadeIn) tl.to(paths, { autoAlpha: 1, duration: 0.15, ease: "none" }, 0);
    tl.to(paths, { strokeDashoffset: -1, duration: 0.6, ease: "power3.inOut", stagger: (i) => order(i) * 0.18 }, fadeIn ? 0.08 : 0)
      .to(bg, { autoAlpha: 0, duration: 0.5, ease: "power2.inOut" }, fadeIn ? 0.2 : 0.12);
    return new Promise((res) => tl.eventCallback("onComplete", () => { clear(); res(); }));
  }

  // remember that the next page should open by wiping the lines away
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
