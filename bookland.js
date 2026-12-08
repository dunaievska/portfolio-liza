/* =====================================================================
   BookLand case — motion on top of case.js
   (case.js already runs Lenis, the curtain, the hero intro, the phone stage,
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

  /* ---------- hero: the two phones rise, then drift apart under the cursor ---------- */
  const hv = $(".bk-hv");
  if (hv) {
    const lys = $$("[data-dev]", hv);
    gsap.from($(".bk-hv__glow", hv), { autoAlpha: 0, scale: 0.6, duration: 2.4, delay: 0.6, ease: "expo.out" });
    gsap.from(lys[1], { yPercent: 14, autoAlpha: 0, duration: 1.8, delay: 0.8, ease: "expo.out" });
    gsap.from(lys[0], { xPercent: -8, yPercent: 8, autoAlpha: 0, duration: 1.8, delay: 1.1, ease: "expo.out" });
    $$(".ph", hv).forEach((p, i) => gsap.to(p, { y: -8, duration: 3 + i * 0.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.4 + i * 0.3 }));
    if (fine && wide) {
      const card = hv.closest(".cs-hero__card");
      const mv = lys.map((el) => ({ d: +el.dataset.dev, x: gsap.quickTo(el, "x", { duration: 1.2, ease: "power3" }), y: gsap.quickTo(el, "y", { duration: 1.2, ease: "power3" }) }));
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        mv.forEach((l) => { l.x(px * 28 * l.d); l.y(py * 18 * l.d); });
      });
      card.addEventListener("pointerleave", () => mv.forEach((l) => { l.x(0); l.y(0); }));
    }
  }

  /* ---------- competitor table: rows slide in, marks pop column by column,
     the BookLand column rises last and lights up green ---------- */
  const cmp = $("[data-cmp]");
  if (cmp) {
    const rows = $$(".bk-cmp__row:not(.bk-cmp__row--head)", cmp);
    const marks = (col) => rows.map((r) => $$(".bk-mk", r)[col]);
    const tl = gsap.timeline({ scrollTrigger: { trigger: cmp, start: "top 78%" } })
      .from(cmp, { y: 60, autoAlpha: 0, duration: 1.2, ease: "expo.out" })
      .from(rows, { x: -20, autoAlpha: 0, duration: 0.7, stagger: 0.06, ease: "expo.out" }, 0.3);
    for (let c = 0; c < 4; c++) tl.from(marks(c), { scale: 0, duration: 0.45, stagger: 0.04, ease: "back.out(3)" }, 0.7 + c * 0.18);
    tl.from(".bk-cmp__col", { scaleY: 0, duration: 0.9, ease: "expo.out" }, 1.4)
      .from(".bk-cmp__row--head .is-bk", { autoAlpha: 0, y: 10, duration: 0.5 }, 1.7)
      .from(marks(4), { scale: 0, rotation: -90, duration: 0.6, stagger: 0.08, ease: "back.out(3)" }, 1.8);
  }

  /* ---------- App Store cards: rise one after another, then float at two depths ---------- */
  const store = $("[data-store]");
  if (store) {
    const cards = $$(".bk-store__card", store);
    gsap.from(cards, {
      y: wide ? 160 : 40, autoAlpha: 0, rotation: (i) => (i % 2 ? 4 : -4), duration: 1.4, stagger: 0.12, ease: "expo.out",
      scrollTrigger: { trigger: store, start: "top 75%" },
    });
    if (wide) {
      cards.forEach((c) => {
        const d = +c.dataset.depth;
        gsap.fromTo($("img", c), { y: 50 * d }, {
          y: -50 * d, ease: "none",
          scrollTrigger: { trigger: store, start: "top bottom", end: "bottom top", scrub: 0.8 },
        });
      });
      gsap.fromTo(".bk-store__blob--a", { x: -60, y: -40 }, { x: 80, y: 60, ease: "none", scrollTrigger: { trigger: store, start: "top bottom", end: "bottom top", scrub: 1 } });
      gsap.fromTo(".bk-store__blob--b", { x: 60, y: 60 }, { x: -80, y: -60, ease: "none", scrollTrigger: { trigger: store, start: "top bottom", end: "bottom top", scrub: 1 } });
    }
  }

  /* ---------- key flows: the line draws, the seven screens deal out left to right ---------- */
  $$("[data-flow]").forEach((flow) => {
    gsap.timeline({ scrollTrigger: { trigger: flow, start: "top 82%" } })
      .from($$(".bk-flow__head > :not(i)", flow), { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: "expo.out" })
      .from($(".bk-flow__head i", flow), { scaleX: 0, duration: 1.2, ease: "expo.inOut" }, 0.1)
      .from($$(".bk-flow__steps li", flow), {
        y: wide ? 70 : 30, rotation: wide ? 3 : 0, autoAlpha: 0, duration: 1.1, stagger: 0.07, ease: "expo.out", clearProps: "all",
      }, 0.25);
  });

  /* ---------- research: competitor icons pop, table rows wipe in ---------- */
  $$(".bk-comp").forEach((c) => {
    gsap.from($$("li", c), { y: 20, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: c, start: "top 85%" } });
    gsap.from($$("img", c), { scale: 0.4, rotation: -20, duration: 0.9, stagger: 0.08, ease: "back.out(2.2)", scrollTrigger: { trigger: c, start: "top 85%" } });
  });
  const ui = $(".bk-ui");
  if (ui) gsap.from($$(".bk-ui__row:not(.bk-ui__row--head)", ui), { y: 26, autoAlpha: 0, duration: 0.9, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: ui, start: "top 80%" } });
  $$(".bk-ui__sw i").forEach((d, i) => gsap.from(d, { scale: 0, duration: 0.5, delay: 0.4 + i * 0.05, ease: "back.out(3)", scrollTrigger: { trigger: ui, start: "top 80%" } }));

  /* ---------- insights: each finding slides in, the red arrow draws, the direction answers ---------- */
  const ins = $("[data-ins]");
  if (ins) {
    $$("li", ins).forEach((li) => {
      gsap.timeline({ scrollTrigger: { trigger: li, start: "top 88%" } })
        .from($(".bk-ins__found", li), { x: wide ? -50 : 0, y: wide ? 0 : 20, autoAlpha: 0, duration: 0.9, ease: "expo.out" })
        .from($(".bk-ins__arrow", li), wide ? { scaleX: 0, duration: 0.6, ease: "power2.inOut" } : { scaleY: 0, duration: 0.5, ease: "power2.inOut" }, 0.3)
        .from($(".bk-ins__dir", li), { x: wide ? 50 : 0, y: wide ? 0 : 20, autoAlpha: 0, duration: 0.9, ease: "expo.out" }, 0.55);
    });
  }

  /* ---------- user flow: the four stages connect, home drops into its five tabs ---------- */
  const uf = $("[data-uf]");
  if (uf) {
    const top = $$(".bk-uf__top > .bk-node", uf);
    const arrows = $$(".bk-uf__arrow", uf);
    const tl = gsap.timeline({ scrollTrigger: { trigger: uf, start: "top 75%" } });
    top.forEach((n, i) => {
      tl.from(n, { y: 40, autoAlpha: 0, duration: 0.8, ease: "expo.out" }, i * 0.32);
      if (arrows[i]) tl.from(arrows[i], wide ? { scaleX: 0, duration: 0.35, ease: "power2.inOut" } : { scaleY: 0, duration: 0.35 }, i * 0.32 + 0.4);
    });
    tl.fromTo($(".is-home", uf), { boxShadow: "0 0 0 0 rgba(239,43,61,0.8)" }, { boxShadow: "0 0 0 18px rgba(239,43,61,0)", duration: 1, ease: "power2.out" }, 1.3)
      .from(".bk-uf__drop", { scaleY: 0, duration: 0.4, ease: "power2.in" }, 1.5)
      .from(".bk-uf__bar", { scaleX: 0, duration: 0.8, ease: "power2.inOut" }, 1.85)
      .from($$(".bk-uf__tabs .bk-node", uf), { y: -30, autoAlpha: 0, duration: 0.9, stagger: { each: 0.1, from: "end" }, ease: "expo.out" }, 2.2)
      .from($$(".bk-node li", uf), { x: -8, autoAlpha: 0, duration: 0.5, stagger: 0.015, ease: "power2.out" }, 2.4);
  }

  /* ---------- thank you: the letters bounce up ---------- */
  const end = $(".bk-end__title");
  if (end) {
    end.innerHTML = [...end.textContent].map((c) => (c === " " ? " " : `<span style="display:inline-block">${c}</span>`)).join("");
    gsap.from($$("span", end), { yPercent: 110, rotation: 8, autoAlpha: 0, duration: 1.2, stagger: 0.05, ease: "expo.out", scrollTrigger: { trigger: end, start: "top 85%" } });
  }
})();
