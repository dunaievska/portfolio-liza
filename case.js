/* =====================================================================
   Case study pages — motion
   Smooth scroll (Lenis), curved curtain on enter / leave, scroll reveals.
   Without the libraries (or with reduced motion) everything is simply shown.
   ===================================================================== */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const motion = !reduceMotion && !!(window.gsap && window.ScrollTrigger && window.Lenis);
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const curtain = $(".curtain");

  if (!motion) {
    root.classList.remove("js-anim");
    curtain.classList.remove("is-active");
    document.querySelector(".veil").classList.remove("is-boot");
    $$("a[data-soon]").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "expo.out" });
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- text splitting (keeps <br> line breaks) ---------- */
  function splitChars(el) {
    if (el._chars) return el._chars;
    const lines = el.innerHTML.split(/<br\s*\/?>/i).map((h) => {
      const tmp = document.createElement("div");
      tmp.innerHTML = h;
      return tmp.textContent;
    });
    el.setAttribute("aria-label", lines.join(" ").replace(/\s+/g, " ").trim());
    el.textContent = "";
    const chars = [];
    lines.forEach((line, i) => {
      if (i) el.appendChild(document.createElement("br"));
      // words stay whole: a line may wrap only between words
      line.split(/(\s+)/).forEach((w) => {
        if (!w) return;
        if (!w.trim()) { el.appendChild(document.createTextNode(" ")); return; }
        const word = document.createElement("span");
        word.className = "word";
        word.setAttribute("aria-hidden", "true");
        [...w].forEach((ch) => {
          const mask = document.createElement("span");
          mask.className = "ch-mask";
          const c = document.createElement("span");
          c.className = "ch";
          c.textContent = ch;
          mask.appendChild(c);
          word.appendChild(mask);
          chars.push(c);
        });
        el.appendChild(word);
      });
    });
    return (el._chars = chars);
  }

  /* ---------- smooth scroll ---------- */
  const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  /* ---------- curved curtain ---------- */
  const pFront = $(".curtain__front");
  const pBack = $(".curtain__back");
  const cTitle = $(".curtain__title");
  const cSub = $(".curtain__sub");
  const BULGE = 22;
  const shape = (t, tc, b, bc) => `M0 ${t} Q50 ${tc} 100 ${t} L100 ${b} Q50 ${bc} 0 ${b} Z`;
  const ease = gsap.parseEase("power4.inOut");
  const layer = { f: { mode: "out", p: 0 }, k: { mode: "out", p: 0 } };
  const paint = () => {
    [["f", pFront], ["k", pBack]].forEach(([key, path]) => {
      const { mode, p } = layer[key];
      const e = ease(p);
      const bulge = BULGE * Math.sin(Math.PI * p);
      if (mode === "in") {
        const t = 100 * (1 - e);
        path.setAttribute("d", shape(t, t - bulge, 100, 100));
      } else {
        const b = 100 * (1 - e);
        path.setAttribute("d", shape(0, 0, b, b + bulge));
      }
    });
  };
  const coverIn = () =>
    new Promise((res) => {
      layer.f = { mode: "in", p: 0 };
      layer.k = { mode: "in", p: 0 };
      curtain.classList.add("is-active");
      paint();
      gsap.timeline({ onUpdate: paint, onComplete: res })
        .to(layer.k, { p: 1, duration: 0.85, ease: "none" }, 0)
        .to(layer.f, { p: 1, duration: 0.85, ease: "none" }, 0.12);
    });
  const coverOut = () =>
    new Promise((res) => {
      layer.f = { mode: "out", p: 0 };
      layer.k = { mode: "out", p: 0 };
      gsap.timeline({ onUpdate: paint, onComplete: () => { curtain.classList.remove("is-active"); res(); } })
        .to(layer.f, { p: 1, duration: 0.95, ease: "none" }, 0)
        .to(layer.k, { p: 1, duration: 0.95, ease: "none" }, 0.1);
    });
  const labelIn = (title, sub) => {
    cTitle.textContent = title || "";
    cTitle._chars = null;
    const chars = splitChars(cTitle);
    cSub.textContent = sub || "";
    gsap.fromTo(chars, { yPercent: 110, rotate: 6 }, { yPercent: 0, rotate: 0, stagger: 0.03, duration: 0.9 });
    gsap.fromTo(cSub, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.8, delay: 0.2 });
  };
  const labelOut = () => {
    gsap.to(cTitle.querySelectorAll(".ch"), { yPercent: -110, stagger: 0.02, duration: 0.6, ease: "power3.in" });
    gsap.to(cSub, { autoAlpha: 0, duration: 0.3 });
  };

  let busy = false;
  async function transition(title, sub, action) {
    if (busy) return;
    busy = true;
    lenis.stop();
    await coverIn();
    labelIn(title, sub);
    await wait(sub ? 1300 : 650);
    if (action && action() === false) return; // leaving the page
    labelOut();
    await wait(250);
    await coverOut();
    lenis.start();
    busy = false;
  }

  document.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const link = e.target.closest("a[data-transition], a[data-soon], a[data-smooth]");
    if (!link) return;
    e.preventDefault();
    const href = link.getAttribute("href");
    if (link.hasAttribute("data-smooth")) {
      lenis.scrollTo(href === "#top" ? 0 : href, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
      return;
    }
    if (link.hasAttribute("data-soon")) {
      transition(link.dataset.label, "CASE STUDY COMING SOON");
      return;
    }
    leaveTo(href);
  });

  const veil = $(".veil");
  function leaveTo(href) {
    if (busy) return;
    busy = true;
    lenis.stop();
    gsap.to(veil, { autoAlpha: 1, duration: 0.55, ease: "power2.inOut", onComplete: () => (window.location.href = href) });
  }

  // coming back with the browser's back button: never stay covered
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) { curtain.classList.remove("is-active"); gsap.set(veil, { autoAlpha: 0 }); busy = false; lenis.start(); }
  });

  /* ---------- entrance: a soft fade, then the project info settles in ---------- */
  gsap.set("[data-intro]", { autoAlpha: 0, y: 24 });
  gsap.set("[data-intro-card]", { autoAlpha: 0, y: 60 });
  gsap.set(".cs-hero__copy > *", { autoAlpha: 0, y: 30 });
  gsap.set(veil, { autoAlpha: 1 });
  veil.classList.remove("is-boot");
  const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(1200)]);
  fontsReady.then(() => {
    ScrollTrigger.refresh();
    gsap.timeline({ onComplete: () => lenis.start() })
      .to(veil, { autoAlpha: 0, duration: 0.8, ease: "power2.out" }, 0)
      .to("[data-intro]", { autoAlpha: 1, y: 0, duration: 1 }, 0.2)
      .to("[data-intro-card]", { autoAlpha: 1, y: 0, duration: 1.3 }, 0.3)
      .from(".cs-hero__visual", { scale: 1.08, duration: 1.8 }, 0.3)
      .to(".cs-hero__copy > *", { autoAlpha: 1, y: 0, stagger: 0.08, duration: 1 }, 0.6);
  });

  /* ---------- scroll reveals ---------- */
  gsap.set("[data-fade]", { autoAlpha: 0, y: 40 });
  ScrollTrigger.batch("[data-fade]", {
    start: "top 92%",
    once: true,
    onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 1.1, overwrite: true }),
  });

  $$("[data-rule]").forEach((el) =>
    gsap.from(el, { scaleX: 0, duration: 1.6, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 94%" } })
  );

  $$("[data-img-reveal]").forEach((fig) => {
    const img = $("img", fig);
    gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 88%" } })
      .fromTo(fig, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.inOut" })
      .from(img, { scale: 1.15, duration: 1.8 }, 0);
  });

  /* ---------- final design: mockups with depth ---------- */
  // the big stage grows out of a rounded card while you scroll to it
  $$('[data-mock="stage"]').forEach((fig) => {
    const img = $("img", fig);
    gsap.timeline({ scrollTrigger: { trigger: fig, start: "top bottom", end: "top 20%", scrub: 0.8 } })
      .fromTo(fig, { scale: 0.78, y: 120, borderRadius: 80 }, { scale: 1, y: 0, borderRadius: 20, ease: "none" }, 0)
      .fromTo(img, { scale: 1.3 }, { scale: 1, ease: "none" }, 0);
  });

  // the two phones rise in 3D, one after the other, then drift apart a little
  const duo = $$('[data-mock="duo"]');
  if (duo.length) {
    gsap.set(duo, { transformPerspective: 1400, transformOrigin: "50% 100%" });
    gsap.from(duo, {
      y: 220, rotationX: 28, scale: 0.9, autoAlpha: 0, stagger: 0.18, duration: 1.6, ease: "expo.out",
      scrollTrigger: { trigger: duo[0], start: "top 88%" },
    });
    duo.forEach((fig, i) => {
      gsap.from($("img", fig), { scale: 1.35, duration: 2, ease: "expo.out", delay: i * 0.18, clearProps: "transform",
        scrollTrigger: { trigger: duo[0], start: "top 88%" } });
      gsap.fromTo(fig, { yPercent: i ? 8 : 0 }, {
        yPercent: i ? -4 : 4, ease: "none",
        scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: 1 },
      });
    });
  }

  // wide boards open from the centre like a window, the picture settles inside
  $$('[data-mock="wide"]').forEach((fig) => {
    const img = $("img", fig);
    gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 95%", end: "top 35%", scrub: 0.8 } })
      .fromTo(fig, { clipPath: "inset(10% 14% 10% 14% round 48px)" }, { clipPath: "inset(0% 0% 0% 0% round 20px)", ease: "none" }, 0)
      .fromTo(img, { scale: 1.25 }, { scale: 1, ease: "none" }, 0);
  });

  $$("[data-count]").forEach((el) => {
    const to = parseFloat(el.dataset.count);
    const o = { v: 0 };
    el.textContent = "0";
    gsap.to(o, {
      v: to, duration: 1.8, ease: "power3.out",
      onUpdate: () => (el.textContent = Math.round(o.v)),
      scrollTrigger: { trigger: el, start: "top 90%" },
    });
  });

  /* ---------- top bar: shows after the hero, hides on scroll down ---------- */
  const topbar = $(".topbar");
  const hero = $(".cs-hero");
  let barShown = false;
  const showBar = (on) => {
    if (on === barShown) return;
    barShown = on;
    gsap.to(topbar, { yPercent: on ? 0 : -101, duration: 0.7, ease: on ? "expo.out" : "power3.in", overwrite: true });
  };
  gsap.set(topbar, { y: 0, yPercent: -101 });
  ScrollTrigger.create({
    start: () => hero.offsetHeight * 0.6,
    end: "max",
    onUpdate: (self) => showBar(self.isActive && (self.direction < 0 || self.progress > 0.985)),
    onToggle: (self) => !self.isActive && showBar(false),
  });
  gsap.to(".topbar__progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

  /* ---------- pointer: magnetic links + small cursor ---------- */
  if (finePointer) {
    $$("[data-magnetic]").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
      });
      el.addEventListener("pointerleave", () => gsap.to(el, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, 0.4)", overwrite: "auto" }));
    });

    const cursor = $(".cursor");
    const dot = $(".cursor__dot");
    const cx = gsap.quickTo(cursor, "x", { duration: 0.2, ease: "power3" });
    const cy = gsap.quickTo(cursor, "y", { duration: 0.2, ease: "power3" });
    let mode = "";
    window.addEventListener("pointermove", (e) => {
      cx(e.clientX);
      cy(e.clientY);
      const m = e.target.closest("a, button") ? "link" : "";
      if (m === mode) return;
      mode = m;
      gsap.to(dot, { scale: m ? 2.4 : 1, duration: 0.45, ease: "power3.out" });
    });
    document.addEventListener("mouseleave", () => gsap.to(cursor, { autoAlpha: 0, duration: 0.3 }));
    document.addEventListener("mouseenter", () => gsap.to(cursor, { autoAlpha: 1, duration: 0.3 }));
  }

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
