/* =====================================================================
   Wanderlust case — motion on top of case.js
   (case.js already runs Lenis, the curtain, the hero intro,
   [data-fade], [data-rule], [data-img-reveal] and [data-count]).
   ===================================================================== */
(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap || !window.ScrollTrigger || !document.documentElement.classList.contains("js-anim")) return;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const wide = window.innerWidth >= 768;

  /* ---------- problem: the browser window rises in, a light sweeps across it,
     then it leans gently toward the cursor (the tilt lives on the inner layer) ---------- */
  $$("[data-tilt]").forEach((fig) => {
    const inner = $(".wl-browser__in", fig);
    const shine = $(".wl-browser__shine", fig);
    gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 85%" } })
      .fromTo(fig, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.4, ease: "expo.out" })
      .fromTo(inner, { scale: 0.94 }, { scale: 1, duration: 1.6, ease: "expo.out" }, 0)
      .fromTo(shine, { xPercent: -120 }, { xPercent: 120, duration: 1.4, ease: "power2.inOut" }, 0.5);
    if (!fine || !wide) return;
    const rx = gsap.quickTo(inner, "rotationX", { duration: 0.9, ease: "power3" });
    const ry = gsap.quickTo(inner, "rotationY", { duration: 0.9, ease: "power3" });
    fig.addEventListener("pointermove", (e) => {
      const r = fig.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 6);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 6);
    });
    fig.addEventListener("pointerleave", () => { rx(0); ry(0); });
  });

  /* ---------- before & after: the two windows slide in from the sides ---------- */
  const ba = $("[data-compare]");
  if (ba) {
    const cols = $$(".wl-ba__col", ba);
    gsap.from(cols, {
      x: (i) => (i ? 80 : -80), autoAlpha: 0, duration: 1.4, ease: "expo.out", stagger: 0.12,
      scrollTrigger: { trigger: ba, start: "top 80%" },
    });
    // the redesign's blue glow swells as it reaches the middle of the screen
    gsap.fromTo(".wl-ba__glow", { opacity: 0, scale: 0.9 }, {
      opacity: 0.9, scale: 1.05, ease: "none",
      scrollTrigger: { trigger: ba, start: "top 75%", end: "center 50%", scrub: 0.8 },
    });
  }

  /* ---------- final design stage: grows out of a smaller card, devices follow the mouse ---------- */
  const stage = $("[data-stage]");
  if (stage) {
    const img = $("img", stage);
    gsap.fromTo(stage, { scale: 0.88, borderRadius: 64 }, {
      scale: 1, borderRadius: wide ? 20 : 14, ease: "none",
      scrollTrigger: { trigger: stage, start: "top bottom", end: "top 25%", scrub: 0.8 },
    });
    gsap.fromTo(img, { scale: 1.12, yPercent: 4 }, {
      scale: 1, yPercent: 0, ease: "none",
      scrollTrigger: { trigger: stage, start: "top bottom", end: "center center", scrub: 0.8 },
    });
    if (fine) {
      const mx = gsap.quickTo(img, "x", { duration: 1.2, ease: "power3" });
      const my = gsap.quickTo(img, "y", { duration: 1.2, ease: "power3" });
      stage.addEventListener("pointermove", (e) => {
        const r = stage.getBoundingClientRect();
        mx(-((e.clientX - r.left) / r.width - 0.5) * 24);
        my(-((e.clientY - r.top) / r.height - 0.5) * 16);
      });
      stage.addEventListener("pointerleave", () => { mx(0); my(0); });
    }
  }

  /* ---------- full landing page: each long screenshot scrolls inside its window ---------- */
  $$("[data-scrollshot]").forEach((frame, i) => {
    const img = $("img", frame);
    const dist = () => Math.max(0, img.offsetHeight - frame.offsetHeight);
    const tween = gsap.fromTo(img, { y: 0 }, {
      y: () => -dist(), ease: "none",
      scrollTrigger: { trigger: frame, start: "top 85%", end: "bottom 15%", scrub: 1 + i * 0.25, invalidateOnRefresh: true },
    });
    if (fine) {
      // on hover the page can be scrolled with the pointer, top to bottom
      const q = gsap.quickTo(img, "y", { duration: 1, ease: "power3" });
      frame.addEventListener("pointerenter", () => tween.scrollTrigger.disable(false));
      frame.addEventListener("pointermove", (e) => {
        const r = frame.getBoundingClientRect();
        q(-dist() * Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
      });
      frame.addEventListener("pointerleave", () => { tween.scrollTrigger.enable(); tween.scrollTrigger.refresh(); });
    }
  });

  /* ---------- flight search: the map lights up, the plane flies its route,
     the boarding pass is printed and filled in, the barcode is scanned ---------- */
  const fly = $("[data-fly]");
  if (fly) {
    const card = $(".fly", fly);
    const dots = $$(".fly__map circle", fly);
    const path = $(".fly__path", fly);
    const trail = $(".fly__trail", fly);
    const plane = $(".fly__plane", fly);
    const bob = $(".fly__bob", fly);
    const ticket = $("[data-ticket]", fly);
    const values = $$("[data-type]", fly);
    const bars = $$(".fly-t__code i", fly);
    const laser = $(".fly-t__laser", fly);
    const btn = $(".fly-t__btn", fly);
    const len = path.getTotalLength();
    const fp = { p: 0 };
    const place = () => {
      const at = fp.p * len;
      const a = path.getPointAtLength(Math.max(0, at - 2));
      const b = path.getPointAtLength(Math.min(len, at + 2));
      const c = path.getPointAtLength(at);
      const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90;
      plane.setAttribute("transform", `translate(${c.x} ${c.y}) rotate(${ang})`);
      trail.style.strokeDashoffset = len * (1 - fp.p);
      if (fp.p > 0.02 && fp.p < 0.99 && Math.random() < 0.5) puff(c.x, c.y);
    };
    // contrail: little puffs drift off the plane while it flies
    const svgRoute = $(".fly__route", fly);
    const puff = (x, y) => {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      p.setAttribute("cx", x); p.setAttribute("cy", y); p.setAttribute("r", 4);
      p.setAttribute("fill", "#fff"); p.setAttribute("fill-opacity", "0.55");
      svgRoute.insertBefore(p, plane);
      gsap.to(p, { attr: { r: 14 }, fillOpacity: 0, duration: 1.1, ease: "power2.out", onComplete: () => p.parentNode && p.parentNode.removeChild(p) });
    };
    trail.style.strokeDasharray = len;
    place();
    gsap.set(plane, { autoAlpha: 0 });

    // the values are typed in, one field after another, with a blinking caret
    const type = (el) => {
      const full = el.dataset.type;
      let i = 0;
      el.classList.add("is-typing");
      const id = setInterval(() => {
        el.textContent = full.slice(0, ++i);
        if (i >= full.length) { clearInterval(id); el.classList.remove("is-typing"); }
      }, 42);
    };
    values.forEach((el) => { el.textContent = ""; });

    const flyIn = (tl, at) => tl
      .set(plane, { autoAlpha: 1 }, at)
      .fromTo(fp, { p: 0 }, { p: 1, duration: 2.4, ease: "power2.inOut", onUpdate: place }, at);

    const scan = () => gsap.timeline()
      .set(laser, { left: 0, autoAlpha: 1 })
      .to(laser, { left: "100%", duration: 0.9, ease: "power1.inOut" })
      .to(laser, { left: "0%", duration: 0.7, ease: "power1.inOut" })
      .to(laser, { autoAlpha: 0, duration: 0.2 });

    // dots ripple outward from where the route starts
    const ox = 500, oy = 262;
    const dist = (el) => Math.hypot(el.cx.baseVal.value - ox, el.cy.baseVal.value - oy);

    const tl = gsap.timeline({ paused: true });
    tl.from(dots, { attr: { r: 0 }, duration: 0.7, ease: "back.out(3)", delay: (i, el) => dist(el) * 0.0011 }, 0)
      .from($$(".fly__head > *", fly), { y: 34, autoAlpha: 0, duration: 1, stagger: 0.1, ease: "expo.out" }, 0.1)
      .from(card, { scale: 0.94, y: 40, duration: 1.4, ease: "expo.out" }, 0)
      .fromTo(ticket, { clipPath: "inset(0% 0% 100% 0% round 26px)", y: 70, autoAlpha: 0 },
        { clipPath: "inset(-10% -10% -20% -10% round 26px)", y: 0, autoAlpha: 1, duration: 1.3, ease: "expo.out" }, 0.35)
      .from(".fly-t__perf", wide ? { scaleY: 0, duration: 0.8, ease: "expo.inOut" } : { scaleX: 0, duration: 0.8, ease: "expo.inOut" }, 0.8)
      .from($$(".fly-t__k, .fly-t__f span", fly), { y: 12, autoAlpha: 0, duration: 0.7, stagger: 0.06, ease: "expo.out" }, 0.85);
    values.forEach((el, i) => tl.add(() => type(el), 1.05 + i * 0.22));
    flyIn(tl, 0.5);
    tl.from(".fly-t__check i", { scale: 0, rotation: -90, duration: 0.7, ease: "back.out(2.6)" }, 1.7)
      .from(".fly-t__check path", { strokeDashoffset: 24, duration: 0.5, ease: "power2.out" }, 2.0)
      .from(".fly-t__check", { x: 14, autoAlpha: 0, duration: 0.7, ease: "expo.out" }, 1.6)
      .from(bars, { scaleY: 0, duration: 0.5, stagger: { each: 0.012, from: "start" }, ease: "back.out(2)" }, 1.8)
      .add(scan, 2.5)
      .from(btn, { scale: 0.6, autoAlpha: 0, duration: 0.9, ease: "back.out(2.2)" }, 2.6)
      .add(() => btn.classList.add("is-pulse"), 3.4)
      .add(() => gsap.to(bob, { y: -7, rotation: 5, svgOrigin: "0 0", duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 }), 2.95);

    // a few dots twinkle while the card is on screen
    let tw = 0;
    const twinkle = () => {
      const d = dots[(Math.random() * dots.length) | 0];
      gsap.timeline().set(d, { fill: "#e4e2ff" })
        .to(d, { fillOpacity: 0.75, duration: 0.4, ease: "power2.out" })
        .to(d, { fillOpacity: 0.26, duration: 0.9, ease: "power2.in" })
        .set(d, { clearProps: "fill,fillOpacity" });
    };
    ScrollTrigger.create({
      trigger: card, start: "top 72%", end: "bottom top",
      onEnter: () => tl.play(),
      onToggle: (self) => {
        clearInterval(tw);
        if (self.isActive) tw = setInterval(twinkle, 240);
      },
    });

    // the pass leans toward the cursor, the map drifts the other way
    if (fine && wide) {
      gsap.set(ticket, { transformPerspective: 1400 });
      const rx = gsap.quickTo(ticket, "rotationX", { duration: 0.9, ease: "power3" });
      const ry = gsap.quickTo(ticket, "rotationY", { duration: 0.9, ease: "power3" });
      const mx = gsap.quickTo(".fly__map", "x", { duration: 1.4, ease: "power3" });
      const my = gsap.quickTo(".fly__map", "y", { duration: 1.4, ease: "power3" });
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        ry(px * 5); rx(-py * 5); mx(-px * 18); my(-py * 12);
      });
      card.addEventListener("pointerleave", () => { rx(0); ry(0); mx(0); my(0); });
    }

    // "Find tickets": confetti, the pass is stamped, the plane takes off and comes back along the route
    const stamp = $(".fly-t__stamp", fly);
    const burst = $(".fly-t__burst", fly);
    const colors = ["#f8c511", "#0f96ff", "#8b86ff", "#ff5f7e", "#ffffff"];
    const confetti = () => {
      for (let i = 0; i < 26; i++) {
        const b = document.createElement("i");
        b.style.background = colors[i % colors.length];
        burst.appendChild(b);
        const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 120;
        gsap.fromTo(b, { x: 0, y: 0, rotation: 0, scale: 1, autoAlpha: 1 }, {
          x: Math.cos(a) * d, y: Math.sin(a) * d - 40, rotation: Math.random() * 540 - 270, scale: 0.4 + Math.random() * 0.8,
          duration: 1 + Math.random() * 0.6, ease: "power3.out", onComplete: () => b.parentNode && b.parentNode.removeChild(b),
        });
        gsap.to(b, { autoAlpha: 0, duration: 0.5, delay: 0.8 + Math.random() * 0.5 });
      }
    };
    let busy = false;
    btn.addEventListener("click", () => {
      if (busy || tl.progress() < 1) return;
      busy = true;
      gsap.killTweensOf(bob);
      confetti();
      gsap.timeline({ onComplete: () => {
        busy = false;
        gsap.to(bob, { y: -7, rotation: 5, svgOrigin: "0 0", duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
      } })
        .to(btn, { scale: 0.92, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.out" })
        .fromTo(stamp, { scale: 2.4, rotation: -4, autoAlpha: 0 }, { scale: 1, rotation: -12, autoAlpha: 1, duration: 0.5, ease: "back.out(2.2)" }, 0.1)
        .to(ticket, { x: 6, duration: 0.05, yoyo: true, repeat: 5, ease: "none" }, 0.45)
        .to(bob, { x: 260, y: -220, scale: 0.35, rotation: 0, duration: 0.9, ease: "power3.in" }, 0.1)
        .add(() => { fp.p = 0; place(); gsap.set(bob, { x: 0, y: 0, scale: 1 }); })
        .fromTo(fp, { p: 0 }, { p: 1, duration: 2, ease: "power2.inOut", onUpdate: place })
        .add(scan, "-=0.6")
        .to(stamp, { autoAlpha: 0, scale: 0.9, duration: 0.6 }, "+=1.2");
    });
  }

  /* ---------- hero: the laptop and the phone drift apart under the cursor ---------- */
  const devs = $(".wl-devs");
  if (devs && fine && wide) {
    const hcard = devs.closest(".cs-hero__card");
    const layers = $$("[data-dev]", devs).map((el) => ({
      d: +el.dataset.dev,
      x: gsap.quickTo(el, "x", { duration: 1.2, ease: "power3" }),
      y: gsap.quickTo(el, "y", { duration: 1.2, ease: "power3" }),
    }));
    hcard.addEventListener("pointermove", (e) => {
      const r = hcard.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      layers.forEach((l) => { l.x(px * 26 * l.d); l.y(py * 18 * l.d); });
    });
    hcard.addEventListener("pointerleave", () => layers.forEach((l) => { l.x(0); l.y(0); }));
  }
  if (devs) gsap.from($("[data-dev='1']", devs), { xPercent: 12, autoAlpha: 0, duration: 1.6, delay: 1.1, ease: "expo.out" });

  /* ---------- AI steps: they arrive one by one, the highlight travels to Claude ---------- */
  const steps = $("[data-steps]");
  if (steps) {
    const items = [...steps.children];
    items.forEach((li) => li.classList.remove("is-on"));
    gsap.timeline({ scrollTrigger: { trigger: steps, start: "top 80%" } })
      .from(items, { y: 70, autoAlpha: 0, duration: 1.1, stagger: 0.18, ease: "expo.out" })
      .add(() => items[0].classList.add("is-on"), 0.5)
      .add(() => { items[0].classList.remove("is-on"); items[1].classList.add("is-on"); }, 1.3);
  }

  /* ---------- archetype boards drift at different speeds ---------- */
  const boards = $$("[data-boards] figure");
  if (wide) boards.forEach((b, i) => gsap.fromTo(b, { y: 80 + i * 70, rotation: i ? 3 : -3 }, {
    y: -40 - i * 40, rotation: 0, ease: "none",
    scrollTrigger: { trigger: b.parentNode, start: "top bottom", end: "bottom top", scrub: 0.8 },
  }));

  /* ---------- sitemap: the tree grows from the root ---------- */
  const map = $("[data-map]");
  if (map) {
    const cols = $$(".wl-map__cols > li", map);
    gsap.timeline({ scrollTrigger: { trigger: map, start: "top 80%" } })
      .from(".wl-map__root", { scale: 0.6, autoAlpha: 0, duration: 0.9, ease: "back.out(1.8)" })
      .from(".wl-map__stem", { scaleY: 0, duration: 0.4, ease: "power2.out" }, "-=0.3")
      .from(".wl-map__bus", { scaleX: 0, duration: 0.9, ease: "expo.inOut" }, "-=0.1")
      .from(cols, { y: 40, autoAlpha: 0, duration: 0.9, stagger: 0.06, ease: "expo.out" }, "-=0.45")
      .from(".wl-map__global p", { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.1, ease: "expo.out" }, "-=0.6");
  }


  /* ---------- trip card: the plane flies Search > Choose > Book > Fly as the page scrolls ---------- */
  const trip = $("[data-trip]");
  if (trip) {
    const path = $(".wl-trip__path", trip);
    const trail = $(".wl-trip__trail", trip);
    const plane = $(".wl-trip__plane", trip);
    const stops = $$(".wl-trip__stop", trip);
    const len = path.getTotalLength();
    // where each stop sits along the route, 0..1
    const at = stops.map((g) => {
      const m = g.transform.baseVal.consolidate().matrix;
      let best = 0, bd = Infinity;
      for (let i = 0; i <= 200; i++) {
        const p = path.getPointAtLength((len * i) / 200);
        const d = Math.hypot(p.x - m.e, p.y - m.f);
        if (d < bd) { bd = d; best = i / 200; }
      }
      return best;
    });
    trail.style.strokeDasharray = len;
    const st = { p: 0 };
    const place = () => {
      const l = st.p * len;
      const a = path.getPointAtLength(Math.max(0, l - 2));
      const b = path.getPointAtLength(Math.min(len, l + 2));
      const c = path.getPointAtLength(l);
      plane.setAttribute("transform", `translate(${c.x} ${c.y}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90})`);
      trail.style.strokeDashoffset = len * (1 - st.p);
      stops.forEach((g, i) => g.classList.toggle("is-on", st.p >= at[i] - 0.01));
    };
    place();
    gsap.to(st, {
      p: 1, ease: "none", onUpdate: place,
      scrollTrigger: { trigger: trip, start: "top 85%", end: "bottom 35%", scrub: 1 },
    });
    gsap.to($(".wl-trip__bob", trip), { y: -4, rotation: 4, svgOrigin: "0 0", duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
    gsap.from($$(".wl-trip__head > *, .wl-trip__foot span", trip), {
      y: 20, autoAlpha: 0, duration: 0.9, stagger: 0.07, ease: "expo.out",
      scrollTrigger: { trigger: trip, start: "top 85%" },
    });
  }

  /* ---------- wireframe flows: the line draws, the four steps follow it ---------- */
  $$("[data-flow]").forEach((flow) => {
    const line = $(".wl-flow__head i", flow);
    const cards = $$(".wl-flow__steps li", flow);
    gsap.timeline({ scrollTrigger: { trigger: flow, start: "top 82%" } })
      .from(flow, { y: 40, autoAlpha: 0, duration: 1.1, ease: "expo.out" })
      .from($$(".wl-flow__head > :not(i)", flow), { y: 20, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: "expo.out" }, 0.15)
      .from($(".wl-flow__no", flow), { scale: 0.4, rotation: -20, duration: 0.9, ease: "back.out(2.4)" }, 0.2)
      .from(line, { scaleX: 0, duration: 1.2, ease: "expo.inOut" }, 0.25)
      .from(cards, { y: 30, autoAlpha: 0, duration: 1, stagger: 0.12, ease: "expo.out", clearProps: "all" }, 0.4)
      .from($$(".wl-flow__steps span", flow), { scale: 0, duration: 0.6, stagger: 0.12, ease: "back.out(3)" }, 0.7);
  });
})();
