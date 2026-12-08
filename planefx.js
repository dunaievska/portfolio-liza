/* =====================================================================
   Plane transition between the home page and the Wanderlust case.
   Leaving: a plane crosses the screen and its contrail swells into the sky
   that covers the page; a boarding caption shows where we are flying.
   Arriving: the next page opens under the same sky, the plane flies on
   and its trail cuts the sky away to reveal the page.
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
    out: { sky: "#110b54", kicker: "( NOW BOARDING )", title: "WANDERLUST", chip: "KBP&nbsp; ✈ &nbsp;WLT &nbsp;·&nbsp; GATE 03 &nbsp;·&nbsp; SEAT 1A" },
    home: { sky: "#1202e7", kicker: "( FLYING HOME )", title: "LIZA DUNAIEVSKA", chip: "WLT&nbsp; ✈ &nbsp;HOME &nbsp;·&nbsp; ALL WORKS" },
  };

  /* ---------- the overlay ---------- */
  const el = (tag, cls, parent, ns) => {
    const n = ns ? document.createElementNS(NS, tag) : document.createElement(tag);
    if (cls) n.setAttribute("class", cls);
    if (parent) parent.appendChild(n);
    return n;
  };
  function build(route, dir, arriving) {
    const W = window.innerWidth, H = window.innerHeight;
    const fx = el("div", "pfx", document.body);
    fx.style.setProperty("--sky", route.sky);
    const svg = el("svg", "pfx__svg", fx, true);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("preserveAspectRatio", "none");
    // a climbing curve across the screen; flying home it mirrors right to left
    const X = (x) => (dir > 0 ? x : W - x);
    const d = `M${X(-0.18 * W)} ${0.92 * H} C${X(0.22 * W)} ${1.0 * H}, ${X(0.5 * W)} ${0.2 * H}, ${X(1.2 * W)} ${0.06 * H}`;
    let fat;
    if (arriving) {
      // the sky with a hole the trail cuts into it
      const defs = el("defs", "", svg, true);
      const mask = el("mask", "", defs, true);
      mask.setAttribute("id", "pfxMask");
      mask.setAttribute("maskUnits", "userSpaceOnUse");
      const mr = el("rect", "", mask, true);
      ["x", "y"].forEach((a) => mr.setAttribute(a, -50));
      mr.setAttribute("width", W + 100); mr.setAttribute("height", H + 100); mr.setAttribute("fill", "#fff");
      fat = el("path", "", mask, true);
      fat.setAttribute("stroke", "#000");
      const sky = el("rect", "pfx__sky", svg, true);
      ["x", "y"].forEach((a) => sky.setAttribute(a, -50));
      sky.setAttribute("width", W + 100); sky.setAttribute("height", H + 100);
      sky.setAttribute("mask", "url(#pfxMask)");
    } else {
      fat = el("path", "pfx__fat", svg, true);
    }
    fat.setAttribute("d", d);
    fat.setAttribute("fill", "none");
    fat.setAttribute("stroke-linecap", "round");
    const trail = el("path", "pfx__trail", svg, true);
    trail.setAttribute("d", d);
    const trail2 = el("path", "pfx__trail pfx__trail--b", svg, true);
    trail2.setAttribute("d", d);
    const puffs = el("g", "", svg, true);
    const plane = el("g", "pfx__plane", svg, true);
    const s = Math.max(4.2, Math.min(W, H) / 120);
    plane.innerHTML = `<g class="pfx__bank"><g transform="scale(${s}) translate(-12 -12)"><path d="${PLANE}" fill="rgba(0,0,0,.25)" transform="translate(1.6 2.4)"/><path d="${PLANE}" fill="#f8c511"/></g></g>`;

    const clouds = el("div", "pfx__clouds", fx);
    for (let i = 0; i < 7; i++) {
      const c = el("i", "", clouds);
      c.style.top = `${8 + i * 13}%`;
      c.style.setProperty("--w", `${120 + ((i * 53) % 160)}px`);
      c.style.opacity = (0.08 + (i % 3) * 0.05).toFixed(2);
    }
    const label = el("div", "pfx__label", fx);
    label.innerHTML = `<p class="pfx__kicker">${route.kicker}</p><p class="pfx__title">${[...route.title].map((ch) => (ch === " " ? "<span>&nbsp;</span>" : `<span>${ch}</span>`)).join("")}</p><p class="pfx__chip">${route.chip}</p>`;

    if (!arriving) {
      gsap.set(label.querySelectorAll(".pfx__title span"), { yPercent: 115 });
      gsap.set(label.querySelectorAll(".pfx__kicker, .pfx__chip"), { autoAlpha: 0 });
    }
    const len = fat.getTotalLength();
    const diag = Math.hypot(W, H);
    const st = { p: 0, w: 0 };
    const paint = () => {
      const at = st.p * len;
      const a = fat.getPointAtLength(Math.max(0, at - 2));
      const b = fat.getPointAtLength(Math.min(len, at + 2));
      const c = fat.getPointAtLength(at);
      const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90;
      plane.setAttribute("transform", `translate(${c.x} ${c.y}) rotate(${ang})`);
      fat.style.strokeDasharray = `${len} ${len}`;
      fat.style.strokeDashoffset = len * (1 - st.p);
      fat.setAttribute("stroke-width", st.w);
      [trail, trail2].forEach((t) => { t.style.strokeDasharray = `${len} ${len}`; t.style.strokeDashoffset = len * (1 - st.p); });
      if (st.p > 0.03 && st.p < 0.97 && Math.random() < 0.55) {
        const p = el("circle", "", puffs, true);
        p.setAttribute("cx", c.x); p.setAttribute("cy", c.y); p.setAttribute("r", s * 1.2);
        p.setAttribute("fill", "#fff"); p.setAttribute("fill-opacity", "0.5");
        gsap.to(p, { attr: { r: s * 4.5 }, fillOpacity: 0, duration: 0.9, ease: "power2.out", onComplete: () => p.parentNode && p.parentNode.removeChild(p) });
      }
    };
    paint();
    return { fx, st, paint, diag, label, clouds, plane, trail, trail2, s, dir };
  }

  // clouds rush past against the direction of flight
  const cloudsDrift = (fx, dir) => {
    const W = window.innerWidth;
    return gsap.fromTo(fx.clouds.children, { x: dir > 0 ? W + 60 : -360 }, {
      x: dir > 0 ? -360 : W + 60, duration: (i) => 0.8 + (i % 3) * 0.35, ease: "none", repeat: -1,
      stagger: { each: 0.15, from: "random" },
    });
  };

  const labelIn = (fx) => gsap.timeline()
    .fromTo(fx.label.querySelector(".pfx__kicker"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "expo.out" }, 0)
    .fromTo(fx.label.querySelectorAll(".pfx__title span"), { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 0.9, stagger: 0.03, ease: "expo.out" }, 0.05)
    .fromTo(fx.label.querySelector(".pfx__chip"), { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1, duration: 0.7, ease: "back.out(2)" }, 0.35);

  /* ---------- leaving: the trail swells into the sky ---------- */
  function leave(href, route, dir) {
    if (document.querySelector(".pfx")) return;
    const fx = build(route, dir, false);
    fx.fx.classList.add("is-leaving");
    sessionStorage.setItem(KEY, JSON.stringify({ r: route === ROUTES.out ? "out" : "home", dir, t: Date.now() }));
    if (route === ROUTES.home) sessionStorage.setItem("ld-seen", "1");
    gsap.timeline({ onComplete: () => { window.location.href = href; } })
      .to(fx.st, { p: 1, duration: 1.25, ease: "power2.inOut", onUpdate: fx.paint }, 0)
      .to(fx.st, { w: fx.diag * 2.3, duration: 1.15, ease: "power3.in" }, 0.15)
      .fromTo(fx.plane.querySelector(".pfx__bank"), { scale: 0.7 }, { scale: 1.25, duration: 1.25, ease: "power1.in" }, 0)
      .add(() => { fx.fx.classList.add("is-covered"); fx.clouds.drift = cloudsDrift(fx, dir); }, 1.0)
      .add(labelIn(fx), 1.0)
      .to({}, { duration: 0.55 });
  }

  /* ---------- arriving: the plane flies on and cuts the sky away ---------- */
  function arrive(info) {
    const route = ROUTES[info.r];
    const fx = build(route, info.dir, true);
    fx.fx.classList.add("is-covered");
    root.classList.remove("pfx-arrive");
    const chars = fx.label.querySelectorAll(".pfx__title span");
    gsap.set(fx.plane, { autoAlpha: 0 });
    const drift = cloudsDrift(fx, info.dir);
    gsap.timeline({ delay: 0.25, onComplete: () => { drift.kill(); fx.fx.parentNode && fx.fx.parentNode.removeChild(fx.fx); } })
      .to(fx.label.querySelector(".pfx__kicker"), { autoAlpha: 0, y: -14, duration: 0.4, ease: "power2.in" }, 0)
      .to(chars, { yPercent: -115, rotate: -4, duration: 0.55, stagger: 0.02, ease: "power3.in" }, 0)
      .to(fx.label.querySelector(".pfx__chip"), { autoAlpha: 0, scale: 0.9, duration: 0.35, ease: "power2.in" }, 0.1)
      .set(fx.plane, { autoAlpha: 1 }, 0.3)
      .to(fx.st, { p: 1, duration: 1.3, ease: "power2.inOut", onUpdate: fx.paint }, 0.3)
      .to(fx.st, { w: fx.diag * 2.3, duration: 1.15, ease: "power3.in" }, 0.5)
      .fromTo(fx.plane.querySelector(".pfx__bank"), { scale: 1.35 }, { scale: 0.75, duration: 1.3, ease: "power1.out" }, 0.3)
      .to(fx.clouds, { autoAlpha: 0, duration: 0.6 }, 1.1)
      .to([fx.trail, fx.trail2], { autoAlpha: 0, duration: 0.5 }, 1.3);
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
    let route = null, dir = 1;
    if (onHome && file === "wanderlust.html") route = ROUTES.out;
    else if (onWl && (file === "index.html" || file === "./" || file === "/")) { route = ROUTES.home; dir = -1; }
    if (!route) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    leave(href, route, dir);
  }, true);

  // back / forward cache: never come back covered
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.querySelectorAll(".pfx").forEach((n) => n.parentNode.removeChild(n));
    root.classList.remove("pfx-arrive");
  });
})();
