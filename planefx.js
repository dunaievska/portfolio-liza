/* =====================================================================
   Plane transition between the home page and the Wanderlust case.
   Leaving: a plane sweeps past the camera, its contrail swells into the
   sky, clouds rush by and a boarding pass gets stamped.
   Arriving: the page waits behind an airplane window: the window opens,
   the shade slides up and the camera flies through the glass.
   ===================================================================== */
(() => {
  "use strict";
  const KEY = "ld-plane";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap) { root.classList.remove("pfx-arrive"); sessionStorage.removeItem(KEY); return; }

  const page = location.pathname.split("/").pop() || "index.html";
  const onHome = page === "index.html" || page === "";
  const onWl = page === "wanderlust.html";
  const NS = "http://www.w3.org/2000/svg";
  const PLANE = "M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z";
  const ROUTES = {
    out: { sky: "#110b54", sky2: "#2a1bd6", kicker: "( NOW BOARDING )", title: "WANDERLUST", from: "KBP", fromN: "KYIV", to: "WLT", toN: "WANDERLUST", gate: "03", seat: "1A" },
    home: { sky: "#1202e7", sky2: "#4a3cff", kicker: "( FLYING HOME )", title: "LIZA DUNAIEVSKA", from: "WLT", fromN: "WANDERLUST", to: "HOM", toN: "HOME", gate: "01", seat: "2C" },
  };

  const el = (tag, cls, parent, ns) => {
    const n = ns ? document.createElementNS(NS, tag) : document.createElement(tag);
    if (cls) n.setAttribute("class", cls);
    if (parent) parent.appendChild(n);
    return n;
  };
  const kill = (n) => n && n.parentNode && n.parentNode.removeChild(n);

  /* ---------- shared pieces: sky, clouds, speed lines, the boarding pass ---------- */
  function shell(route) {
    const fx = el("div", "pfx", document.body);
    fx.style.setProperty("--sky", route.sky);
    fx.style.setProperty("--sky2", route.sky2);
    const back = el("div", "pfx__back", fx);
    const clouds = el("div", "pfx__clouds", fx);
    for (let i = 0; i < 9; i++) {
      const c = el("i", "", clouds);
      c.style.top = `${4 + i * 11}%`;
      c.style.setProperty("--w", `${140 + ((i * 67) % 220)}px`);
      c.style.opacity = (0.06 + (i % 3) * 0.05).toFixed(2);
    }
    const lines = el("div", "pfx__lines", fx);
    for (let i = 0; i < 14; i++) {
      const l = el("i", "", lines);
      l.style.top = `${(i * 37) % 100}%`;
      l.style.width = `${80 + ((i * 53) % 220)}px`;
    }
    const label = el("div", "pfx__label", fx);
    label.innerHTML = `
      <p class="pfx__kicker">${route.kicker}</p>
      <p class="pfx__title">${[...route.title].map((ch) => (ch === " " ? "<span>&nbsp;</span>" : `<span>${ch}</span>`)).join("")}</p>
      <div class="pfx__pass">
        <div class="pfx__pass-main">
          <div><small>FROM</small><b>${route.from}</b><em>${route.fromN}</em></div>
          <i class="pfx__pass-fly"><svg viewBox="0 0 24 24"><path d="${PLANE}" fill="currentColor" transform="rotate(90 12 12)"/></svg></i>
          <div><small>TO</small><b>${route.to}</b><em>${route.toN}</em></div>
        </div>
        <i class="pfx__pass-perf"></i>
        <div class="pfx__pass-stub"><div><small>GATE</small><b>${route.gate}</b></div><div><small>SEAT</small><b>${route.seat}</b></div></div>
        <span class="pfx__stamp">BOARDED ✓</span>
      </div>`;
    return { fx, back, clouds, lines, label };
  }
  const drift = (s, dir) => {
    const W = window.innerWidth;
    return [
      gsap.fromTo(s.clouds.children, { x: dir > 0 ? W + 80 : -460 }, {
        x: dir > 0 ? -460 : W + 80, duration: (i) => 0.7 + (i % 3) * 0.3, ease: "none", repeat: -1, stagger: { each: 0.12, from: "random" },
      }),
      gsap.fromTo(s.lines.children, { x: dir > 0 ? W + 40 : -340 }, {
        x: dir > 0 ? -340 : W + 40, duration: (i) => 0.28 + (i % 4) * 0.08, ease: "none", repeat: -1, stagger: { each: 0.05, from: "random" },
      }),
    ];
  };
  const labelIn = (s) => gsap.timeline()
    .fromTo(s.label.querySelector(".pfx__kicker"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "expo.out" }, 0)
    .fromTo(s.label.querySelectorAll(".pfx__title span"), { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 0.9, stagger: 0.03, ease: "expo.out" }, 0.05)
    .fromTo(s.label.querySelector(".pfx__pass"), { autoAlpha: 0, y: 60, rotateX: -50, transformPerspective: 900 }, { autoAlpha: 1, y: 0, rotateX: 0, duration: 1, ease: "expo.out" }, 0.25)
    .from(s.label.querySelector(".pfx__pass-perf"), { scaleY: 0, duration: 0.5, ease: "expo.inOut" }, 0.55)
    .fromTo(s.label.querySelector(".pfx__pass-fly"), { x: -30, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.7, ease: "expo.out" }, 0.6)
    .fromTo(s.label.querySelector(".pfx__stamp"), { scale: 2.6, rotate: -2, autoAlpha: 0 }, { scale: 1, rotate: -12, autoAlpha: 1, duration: 0.45, ease: "back.out(2.4)" }, 0.95)
    .to(s.label.querySelector(".pfx__pass"), { x: 5, duration: 0.05, yoyo: true, repeat: 5, ease: "none" }, 1.2);

  /* ---------- leaving: the plane sweeps past and its trail becomes the sky ---------- */
  function leave(href, key, dir) {
    if (document.querySelector(".pfx")) return;
    const route = ROUTES[key];
    sessionStorage.setItem(KEY, JSON.stringify({ r: key, dir, t: Date.now() }));
    if (key === "home") sessionStorage.setItem("ld-seen", "1");
    const s = shell(route);
    s.fx.classList.add("is-leaving");
    const W = window.innerWidth, H = window.innerHeight;
    const svg = el("svg", "pfx__svg", s.fx, true);
    s.fx.insertBefore(svg, s.clouds);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("preserveAspectRatio", "none");
    const X = (x) => (dir > 0 ? x : W - x);
    const d = `M${X(-0.2 * W)} ${0.95 * H} C${X(0.2 * W)} ${1.02 * H}, ${X(0.48 * W)} ${0.25 * H}, ${X(1.25 * W)} ${0.02 * H}`;
    const defs = el("defs", "", svg, true);
    defs.innerHTML = `<linearGradient id="pfxG" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${route.sky}"/><stop offset="1" stop-color="${route.sky2}"/></linearGradient>`;
    const fat = el("path", "pfx__fat", svg, true);
    const t1 = el("path", "pfx__trail", svg, true);
    const t2 = el("path", "pfx__trail pfx__trail--b", svg, true);
    [fat, t1, t2].forEach((p) => p.setAttribute("d", d));
    const puffs = el("g", "", svg, true);
    const sc = Math.max(4.4, Math.min(W, H) / 110);
    const mk = (cls) => {
      const g = el("g", cls, svg, true);
      g.innerHTML = `<g class="pfx__bank"><g transform="scale(${sc}) translate(-12 -12)"><path d="${PLANE}" fill="rgba(0,0,0,.28)" transform="translate(1.8 2.6)"/><path d="${PLANE}" fill="#f8c511"/><path d="M11.5 2C10.67 2 10 2.67 10 3.5V9l-3 1.9 4.5-1.4z" fill="#fff" fill-opacity=".35"/></g></g>`;
      return g;
    };
    const ghosts = [mk("pfx__ghost"), mk("pfx__ghost"), mk("pfx__ghost")];
    const plane = mk("pfx__plane");
    const sun = el("i", "pfx__sun", s.fx);
    sun.style.left = dir > 0 ? "88%" : "12%";

    const len = fat.getTotalLength();
    const diag = Math.hypot(W, H);
    const st = { p: 0, w: 0, k: 0.6 };
    const at = (p) => {
      const L = Math.max(0, Math.min(1, p)) * len;
      const a = fat.getPointAtLength(Math.max(0, L - 2)), b = fat.getPointAtLength(Math.min(len, L + 2)), c = fat.getPointAtLength(L);
      return { c, ang: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90 };
    };
    const place = (g, p, k) => {
      const { c, ang } = at(p);
      // bank into the turn: the wings narrow as the curve tightens
      g.setAttribute("transform", `translate(${c.x} ${c.y}) rotate(${ang}) scale(${k * (0.82 + 0.18 * Math.cos(p * Math.PI * 2))} ${k})`);
      return c;
    };
    const paint = () => {
      const c = place(plane, st.p, st.k);
      ghosts.forEach((g, i) => place(g, st.p - 0.018 * (i + 1), st.k * (1 - 0.04 * (i + 1))));
      fat.style.strokeDasharray = `${len} ${len}`;
      fat.style.strokeDashoffset = len * (1 - st.p);
      fat.setAttribute("stroke-width", st.w);
      [t1, t2].forEach((t) => { t.style.strokeDasharray = `${len} ${len}`; t.style.strokeDashoffset = len * (1 - st.p); });
      if (st.p > 0.03 && st.p < 0.96 && Math.random() < 0.6) {
        const pf = el("circle", "", puffs, true);
        pf.setAttribute("cx", c.x); pf.setAttribute("cy", c.y); pf.setAttribute("r", sc * 1.3);
        pf.setAttribute("fill", "#fff"); pf.setAttribute("fill-opacity", "0.55");
        gsap.to(pf, { attr: { r: sc * 5 }, fillOpacity: 0, duration: 1, ease: "power2.out", onComplete: () => kill(pf) });
      }
    };
    paint();
    gsap.set(s.label.querySelectorAll(".pfx__kicker, .pfx__pass"), { autoAlpha: 0 });
    gsap.set(s.label.querySelectorAll(".pfx__title span"), { yPercent: 115 });
    gsap.set(s.back, { autoAlpha: 0 });
    let dr = [];
    gsap.timeline({ onComplete: () => { window.location.href = href; } })
      .fromTo(sun, { scale: 0.3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.9, ease: "power2.out" }, 0)
      .to(st, { p: 1, duration: 1.3, ease: "power2.inOut", onUpdate: paint }, 0)
      .to(st, { k: 2.4, duration: 1.3, ease: "power2.in" }, 0)
      .to(st, { w: diag * 2.4, duration: 1.15, ease: "power3.in" }, 0.15)
      .set(s.back, { autoAlpha: 1 }, 1.25)
      .add(() => { s.fx.classList.add("is-covered"); dr = drift(s, dir); }, 0.95)
      .to(sun, { autoAlpha: 0, duration: 0.4 }, 1.1)
      .add(labelIn(s), 1.0)
      .to({}, { duration: 0.35 });
  }

  /* ---------- arriving: through the airplane window ---------- */
  function arrive(info) {
    const route = ROUTES[info.r];
    const s = shell(route);
    s.fx.classList.add("is-covered", "is-arriving");
    root.classList.remove("pfx-arrive");
    const port = el("div", "pfx__port", s.fx);
    port.innerHTML = `<div class="pfx__glass"><i class="pfx__shade"><i></i></i><i class="pfx__shine"></i></div><i class="pfx__frame"></i>`;
    s.fx.insertBefore(port, s.clouds);
    const W = window.innerWidth, H = window.innerHeight;
    const pw = Math.min(W, H) * (W < 768 ? 0.5 : 0.3), ph = pw * 1.4;
    const zoom = (Math.hypot(W, H) / pw) * 2.4;
    const dr = drift(s, info.dir);
    gsap.set(s.label.querySelector(".pfx__stamp"), { rotate: -12 });
    gsap.set(port, { width: 0, height: 0 });
    gsap.timeline({
      delay: 0.2,
      onComplete: () => { dr.forEach((t) => t.kill()); kill(s.fx); },
    })
      .to(s.label.querySelector(".pfx__kicker"), { autoAlpha: 0, y: -14, duration: 0.35, ease: "power2.in" }, 0)
      .to(s.label.querySelectorAll(".pfx__title span"), { yPercent: -115, rotate: -4, duration: 0.5, stagger: 0.02, ease: "power3.in" }, 0)
      .to(s.label.querySelector(".pfx__pass"), { y: 80, autoAlpha: 0, rotateX: 40, transformPerspective: 900, duration: 0.5, ease: "power3.in" }, 0.05)
      .set(s.back, { autoAlpha: 0 }, 0.3)
      .to(port, { width: pw, height: ph, duration: 0.85, ease: "back.out(1.5)" }, 0.35)
      .to(port.querySelector(".pfx__shade"), { yPercent: -102, duration: 0.75, ease: "expo.inOut" }, 1.0)
      .fromTo(port.querySelector(".pfx__shine"), { xPercent: -140 }, { xPercent: 140, duration: 0.9, ease: "power2.inOut" }, 1.2)
      .to(port, { scale: zoom, duration: 0.95, ease: "power3.in" }, 1.75)
      .to(port.querySelector(".pfx__frame"), { autoAlpha: 0, duration: 0.3 }, 2.4)
      .to(s.clouds, { autoAlpha: 0, duration: 0.5 }, 2.0);
  }

  const stored = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  let info = null;
  try { info = stored && JSON.parse(stored); } catch (e) { info = null; }
  if (info && Date.now() - info.t < 15000 && ROUTES[info.r] && ((info.r === "out" && onWl) || (info.r === "home" && onHome))) arrive(info);
  else root.classList.remove("pfx-arrive");

  /* ---------- which links fly ---------- */
  window.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank") return;
    const href = a.getAttribute("href");
    const file = href.split("#")[0];
    let key = null, dir = 1;
    if (onHome && file === "wanderlust.html") key = "out";
    else if (onWl && (file === "index.html" || file === "./" || file === "/")) { key = "home"; dir = -1; }
    if (!key || window.Wipe) return; // the line wipe handles every page change
    e.preventDefault();
    e.stopImmediatePropagation();
    leave(href, key, dir);
  }, true);

  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.querySelectorAll(".pfx").forEach(kill);
    root.classList.remove("pfx-arrive");
  });
})();
