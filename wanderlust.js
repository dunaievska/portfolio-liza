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
    // the redesign glows brighter as it reaches the middle of the screen
    gsap.fromTo(".wl-ba__win--after", { boxShadow: "0 0 0px rgba(18,2,231,0)" }, {
      boxShadow: "0 0 90px rgba(18,2,231,0.65)", ease: "none",
      scrollTrigger: { trigger: ba, start: "top 70%", end: "center 50%", scrub: 0.8 },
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
