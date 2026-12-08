/* =====================================================================
   CleanBreak landing — motion on top of case.js
   (case.js already runs Lenis, the veil, [data-intro], [data-fade]).
   Hero: phones fan out of the centre, stat cards pop and float,
   depth parallax on scroll and mouse. Sections: visuals open like
   windows, tiles/pills/cards arrive in sequence.
   ===================================================================== */
(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap || !window.ScrollTrigger || !document.documentElement.classList.contains("js-anim")) return;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hero = $("[data-hero]");
  const devices = $(".lp-devices");
  const u = () => devices.offsetWidth / (window.innerWidth < 768 ? 1000 : 1440);

  /* ---------- hero ---------- */
  const arc = $(".lp-arc");
  const phones = $$(".lp-dev");
  const main = $(".lp-dev--main");
  const sides = phones.filter((p) => p !== main);
  const stats = $$(".lp-stat");

  gsap.set(arc, { scale: 0.55, autoAlpha: 0, transformOrigin: "50% 50%" });
  gsap.set(main, { y: () => 260 * u(), autoAlpha: 0 });
  gsap.set(sides, {
    x: (i) => (i ? -1 : 1) * 200 * u(), y: () => 120 * u(), rotation: (i) => (i ? 10 : -10),
    scale: 0.86, autoAlpha: 0, transformOrigin: "50% 100%",
  });
  gsap.set(stats, { scale: 0.5, autoAlpha: 0, y: () => 30 * u() });

  const floats = [];
  const intro = gsap.timeline({
    paused: true,
    defaults: { ease: "expo.out" },
    onComplete: () => {
      stats.forEach((el, i) => floats.push(gsap.to(el, {
        y: () => -(8 + i * 3) * u(), duration: 2.4 + i * 0.45, ease: "sine.inOut", yoyo: true, repeat: -1,
      })));
    },
  })
    .to(arc, { scale: 1, autoAlpha: 1, duration: 2.2 }, 0)
    .to(main, { y: 0, autoAlpha: 1, duration: 1.7 }, 0.15)
    .to(sides, { x: 0, y: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 1.8, stagger: 0.08 }, 0.45)
    .to(stats, { scale: 1, autoAlpha: 1, y: 0, duration: 1.1, ease: "back.out(1.7)", stagger: 0.14 }, 1.05);

  const ready = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 1200))]);
  // the case intro sits above the landing: play the hero once it comes into view
  ready.then(() => ScrollTrigger.create({ trigger: hero, start: "top 75%", once: true, onEnter: () => intro.play() }));

  // floats only while the hero is visible
  ScrollTrigger.create({
    trigger: hero, start: "top top", end: "bottom top",
    onToggle: (s) => floats.forEach((t) => (s.isActive ? t.resume() : t.pause())),
  });

  // scroll: the device stack sinks slower than the page, cards drift faster
  // (desktop only: on phones the devices sit under the text and would cover it)
  const wide = window.innerWidth >= 768;
  if (wide) gsap.to(".lp-hero__copy", {
    yPercent: 18, autoAlpha: 0.2, ease: "none",
    scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6 },
  });
  const depthLayers = [arc, ...phones, ...stats];
  depthLayers.forEach((el) => {
    const d = el === arc ? 0.3 : parseFloat(el.dataset.depth) || 1;
    // wrap so the scroll and the intro never fight over the same transform
    const wrap = document.createElement("div");
    wrap.className = "lp-layer";
    el.parentNode.insertBefore(wrap, el);
    wrap.appendChild(el);
    if (wide) gsap.to(wrap, {
      y: () => -d * 90 * u(), ease: "none",
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6, invalidateOnRefresh: true },
    });
    el._wrap = wrap;
    el._depth = d;
  });

  if (fine) {
    // mouse: layers lean by depth; a hovered card lifts
    const movers = depthLayers.map((el) => {
      const inner = document.createElement("div");
      inner.className = "lp-layer";
      el._wrap.insertBefore(inner, el);
      inner.appendChild(el);
      return {
        d: el._depth,
        x: gsap.quickTo(inner, "x", { duration: 1.2, ease: "power3" }),
        y: gsap.quickTo(inner, "y", { duration: 1.2, ease: "power3" }),
      };
    });
    hero.addEventListener("pointermove", (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      movers.forEach((m) => { m.x(nx * m.d * 26 * u()); m.y(ny * m.d * 18 * u()); });
    });
    hero.addEventListener("pointerleave", () => movers.forEach((m) => { m.x(0); m.y(0); }));
    stats.forEach((el) => {
      el.addEventListener("pointerenter", () => gsap.to(el, { scale: 1.08, duration: 0.6, ease: "expo.out", overwrite: "auto" }));
      el.addEventListener("pointerleave", () => gsap.to(el, { scale: 1, duration: 0.6, ease: "power3.out", overwrite: "auto" }));
    });
  }

  /* ---------- section visuals: the card opens like a window, the phone rises into it,
     the floating cards pop in; on scroll the phone and cards drift at different depths ---------- */
  $$("[data-visual]").forEach((fig) => {
    const ph = $(".ph", fig);
    const cards = $$(".lp-fc", fig);
    gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 85%" } })
      .fromTo(fig, { clipPath: "inset(14% 8% 14% 8% round 48px)", y: 60 },
        { clipPath: "inset(0% 0% 0% 0% round 0px)", y: 0, duration: 1.5, ease: "expo.inOut" })
      .from(ph, { yPercent: 22, rotation: 4, duration: 1.8, ease: "expo.out" }, 0.2)
      .from(cards, { scale: 0.7, autoAlpha: 0, y: 24, duration: 0.9, stagger: 0.14, ease: "back.out(1.7)" }, 0.75);
    const st = { trigger: fig, start: "top bottom", end: "bottom top", scrub: 0.8 };
    gsap.fromTo(ph, { y: () => fig.offsetWidth * 0.05 }, { y: () => -fig.offsetWidth * 0.05, ease: "none", scrollTrigger: { ...st, invalidateOnRefresh: true } });
    cards.forEach((el, i) => gsap.fromTo(el, { yPercent: 30 + i * 15 }, { yPercent: -30 - i * 15, ease: "none", scrollTrigger: st }));
  });

  /* ---------- health tiles: the rings spin into place ---------- */
  const tiles = $$("[data-tile]");
  if (tiles.length) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: tiles[0], start: "top 88%" } });
    tl.from(tiles, { y: 50, autoAlpha: 0, duration: 1.1, stagger: 0.12, ease: "expo.out" })
      .from(tiles.map((t) => $("img", t)), { rotation: -140, scale: 0.6, duration: 1.6, stagger: 0.12, ease: "expo.out" }, 0.1);
  }

  /* ---------- pills pop in one after another ---------- */
  $$("[data-pills], .lp-pills--sm").forEach((ul) => {
    gsap.from(ul.children, {
      scale: 0.6, autoAlpha: 0, y: 14, duration: 0.8, stagger: 0.06, ease: "back.out(2)",
      scrollTrigger: { trigger: ul, start: "top 90%" },
    });
  });

  /* ---------- team cards rise, their pictures settle ---------- */
  const people = $$("[data-person]");
  if (people.length) {
    gsap.from(people, {
      y: 120, autoAlpha: 0, rotation: (i) => (i ? 2.5 : -2.5), duration: 1.5, stagger: 0.15, ease: "expo.out",
      scrollTrigger: { trigger: people[0], start: "top 88%" },
    });
    people.forEach((p) => gsap.from($(".lp-person__visual img", p), {
      scale: 1.3, duration: 2, ease: "expo.out", clearProps: "transform",
      scrollTrigger: { trigger: p, start: "top 88%" },
    }));
  }

  /* ---------- download: the card grows in, the phone slides up out of it ---------- */
  const card = $("[data-download]");
  if (card) {
    gsap.fromTo(card, { scale: 0.9, borderRadius: 90 }, {
      scale: 1, borderRadius: window.innerWidth < 768 ? 24 : 40, ease: "none",
      scrollTrigger: { trigger: card, start: "top bottom", end: "top 35%", scrub: 0.8 },
    });
    gsap.fromTo(".lp-download__phone", { y: () => 220 * u(), rotation: 6 }, {
      y: 0, rotation: 0, ease: "none",
      scrollTrigger: { trigger: card, start: "top 95%", end: "top 15%", scrub: 0.8, invalidateOnRefresh: true },
    });
    gsap.from($$(".lp-ring", card), {
      scale: 0.4, autoAlpha: 0, duration: 2.4, stagger: 0.2, ease: "expo.out",
      scrollTrigger: { trigger: card, start: "top 75%" },
    });
  }
})();
