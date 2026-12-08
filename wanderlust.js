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

  /* ---------- problem: the browser window leans toward the cursor ---------- */
  $$("[data-tilt]").forEach((fig) => {
    gsap.from(fig, {
      y: 120, rotationX: 18, autoAlpha: 0, transformPerspective: 1400, duration: 1.6, ease: "expo.out",
      scrollTrigger: { trigger: fig, start: "top 85%" },
    });
    if (!fine) return;
    const rx = gsap.quickTo(fig, "rotationX", { duration: 0.9, ease: "power3" });
    const ry = gsap.quickTo(fig, "rotationY", { duration: 0.9, ease: "power3" });
    gsap.set(fig, { transformPerspective: 1400 });
    fig.addEventListener("pointermove", (e) => {
      const r = fig.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 8);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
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
      .from(ticket, {
        y: wide ? 160 : 60, rotationX: -38, autoAlpha: 0, transformPerspective: 1200, transformOrigin: "50% 100%",
        duration: 1.4, ease: "expo.out",
      }, 0.35)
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
      trigger: card, start: "top 78%", end: "bottom top",
      onEnter: () => tl.play(),
      onToggle: (self) => {
        clearInterval(tw);
        if (self.isActive) tw = setInterval(twinkle, 240);
      },
    });

    // the pass leans toward the cursor, the map drifts the other way
    if (fine && wide) {
      const rx = gsap.quickTo(ticket, "rotationX", { duration: 0.9, ease: "power3" });
      const ry = gsap.quickTo(ticket, "rotationY", { duration: 0.9, ease: "power3" });
      const mx = gsap.quickTo(".fly__map", "x", { duration: 1.4, ease: "power3" });
      const my = gsap.quickTo(".fly__map", "y", { duration: 1.4, ease: "power3" });
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        ry(px * 7); rx(-py * 7); mx(-px * 18); my(-py * 12);
      });
      card.addEventListener("pointerleave", () => { rx(0); ry(0); mx(0); my(0); });
    }

    // "Find tickets": the plane takes off, comes back along the route, the code is re-scanned
    let busy = false;
    btn.addEventListener("click", () => {
      if (busy || tl.progress() < 1) return;
      busy = true;
      gsap.killTweensOf(bob);
      gsap.timeline({ onComplete: () => {
        busy = false;
        gsap.to(bob, { y: -7, rotation: 5, svgOrigin: "0 0", duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
      } })
        .to(btn, { scale: 0.94, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.out" })
        .to(bob, { x: 260, y: -220, scale: 0.35, rotation: 0, duration: 0.9, ease: "power3.in" }, 0.05)
        .add(() => { fp.p = 0; place(); gsap.set(bob, { x: 0, y: 0, scale: 1 }); })
        .fromTo(fp, { p: 0 }, { p: 1, duration: 2, ease: "power2.inOut", onUpdate: place })
        .add(scan, "-=0.6");
    });
  }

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

  /* ---------- wireframe flows: the line draws, the four steps follow it ---------- */
  $$("[data-flow]").forEach((flow) => {
    const line = $(".wl-flow__head i", flow);
    const cards = $$(".wl-flow__steps li", flow);
    gsap.timeline({ scrollTrigger: { trigger: flow, start: "top 82%" } })
      .from($$(".wl-flow__head > :not(i)", flow), { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: "expo.out" })
      .from(line, { scaleX: 0, duration: 1.2, ease: "expo.inOut" }, 0.1)
      .from(cards, { x: wide ? -50 : 30, autoAlpha: 0, duration: 1, stagger: 0.12, ease: "expo.out" }, 0.3);
  });
})();
