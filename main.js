/* =====================================================================
   Liza Dunaievska — portfolio motion
   GSAP + ScrollTrigger for timelines/scroll, Lenis for smooth scroll.
   Without those libraries (or with reduced motion) the page still works:
   it simply shows everything and uses native anchor scrolling.
   ===================================================================== */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const motion = !reduceMotion && !!(window.gsap && window.ScrollTrigger && window.Lenis);
  if (!motion) root.classList.remove("js-anim");

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ------------------------------------------------------------------
   * Text splitting
   * ------------------------------------------------------------------ */
  function splitChars(el) {
    if (el._chars) return el._chars;
    const text = el.textContent;
    if (!el.hasAttribute("aria-hidden") && !el.hasAttribute("aria-label")) el.setAttribute("aria-label", text.trim());
    el.textContent = "";
    const chars = [];
    [...text].forEach((ch) => {
      const mask = document.createElement("span");
      mask.className = "ch-mask";
      mask.setAttribute("aria-hidden", "true");
      const c = document.createElement("span");
      c.className = "ch";
      c.textContent = ch === " " ? " " : ch;
      mask.appendChild(c);
      el.appendChild(mask);
      chars.push(c);
    });
    return (el._chars = chars);
  }

  function splitWords(el) {
    const words = [];
    const nodes = [...el.childNodes];
    el.setAttribute("aria-label", el.textContent.trim());
    el.textContent = "";
    nodes.forEach((n) => {
      const cls = n.nodeType === 1 ? n.className : "";
      n.textContent.split(/(\s+)/).forEach((w) => {
        if (!w) return;
        if (!w.trim()) { el.appendChild(document.createTextNode(" ")); return; }
        const sp = document.createElement("span");
        sp.className = "word" + (cls ? " " + cls : "");
        sp.setAttribute("aria-hidden", "true");
        sp.textContent = w;
        el.appendChild(sp);
        words.push(sp);
      });
    });
    return words;
  }


  /* ------------------------------------------------------------------
   * 5. Floating lines (canvas) — see lines.js
   * ------------------------------------------------------------------ */
  const lines = window.HeroLines(document.querySelector(".hero__lines"), document.querySelector(".hero"));

  /* ------------------------------------------------------------------
   * Works: a click on a picture opens it large (the case opens only
   * from the VIEW CASE link). Click, Esc or scroll closes it.
   * ------------------------------------------------------------------ */
  (() => {
    let box = null, src = null, busy = false;
    const fit = (w, h) => {
      const k = Math.min((innerWidth * 0.9) / w, (innerHeight * 0.86) / h);
      return { w: w * k, h: h * k };
    };
    const toRect = (big, r, w, h) => {
      const dx = r.left + r.width / 2 - innerWidth / 2, dy = r.top + r.height / 2 - innerHeight / 2;
      big.style.transform = `translate(${dx}px, ${dy}px) scale(${r.width / w}, ${r.height / h})`;
    };
    function open(btn) {
      if (box || busy) return;
      const img = btn.querySelector("img");
      const r = img.getBoundingClientRect();
      const n = fit(img.naturalWidth || r.width, img.naturalHeight || r.height);
      src = btn;
      box = document.createElement("div");
      box.className = "zoom";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-label", img.alt);
      const big = document.createElement("img");
      big.className = "zoom__img";
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      big.style.width = n.w + "px";
      big.style.height = n.h + "px";
      toRect(big, r, n.w, n.h);
      const x = document.createElement("span");
      x.className = "zoom__close";
      x.textContent = "CLOSE \u2715";
      box.append(big, x);
      document.body.appendChild(box);
      img.style.visibility = "hidden";
      box.addEventListener("click", close);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        box.classList.add("is-open");
        big.style.transform = "none";
      }));
      window.addEventListener("wheel", close, { passive: true });
      window.addEventListener("touchmove", close, { passive: true });
      window.addEventListener("keydown", onKey);
    }
    function close() {
      if (!box || busy) return;
      busy = true;
      window.removeEventListener("wheel", close);
      window.removeEventListener("touchmove", close);
      window.removeEventListener("keydown", onKey);
      const big = box.querySelector(".zoom__img"), img = src.querySelector("img");
      toRect(big, img.getBoundingClientRect(), big.offsetWidth, big.offsetHeight);
      box.classList.remove("is-open");
      const b = box;
      setTimeout(() => {
        img.style.visibility = "";
        b.parentNode && b.parentNode.removeChild(b);
        box = null; busy = false;
        src.focus({ preventScroll: true });
      }, reduceMotion ? 0 : 560);
    }
    const onKey = (e) => { if (e.key === "Escape") close(); };
    $$("[data-zoom]").forEach((btn) => btn.addEventListener("click", () => open(btn)));
  })();

  /* ==================================================================
   * Fallback: no motion libraries or reduced motion
   * ================================================================== */
  if (!motion) {
    lines.startIntro();
    document.addEventListener("click", (e) => {
      const soon = e.target.closest("a[data-soon]");
      if (soon) e.preventDefault();
    });
    const bar = $(".topbar");
    const hero = $(".hero");
    const onScroll = () => bar.classList.toggle("is-shown", window.scrollY > hero.offsetHeight * 0.9);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return;
  }

  /* ==================================================================
   * Motion
   * ================================================================== */
  const { gsap, ScrollTrigger, Lenis } = window;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "expo.out", duration: 1.2 });

  // ---------- smooth scroll ----------
  gsap.config({ force3D: true });
  ScrollTrigger.config({ ignoreMobileResize: true });
  const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  // ---------- curved curtain ----------
  const curtain = $(".curtain");
  const pFront = $(".curtain__front");
  const pBack = $(".curtain__back");
  const cTitle = $(".curtain__title");
  const cSub = $(".curtain__sub");
  const BULGE = 22;
  const shape = (t, tc, b, bc) => `M0 ${t} Q50 ${tc} 100 ${t} L100 ${b} Q50 ${bc} 0 ${b} Z`;
  const ease = gsap.parseEase("power4.inOut");
  const layer = { f: { mode: "in", p: 0 }, k: { mode: "in", p: 0 } };
  const paint = () => {
    [["f", pFront], ["k", pBack]].forEach(([key, path]) => {
      const { mode, p } = layer[key];
      const e = ease(p);
      const bulge = BULGE * Math.sin(Math.PI * p);
      if (mode === "in") {              // rises from the bottom, centre leading
        const t = 100 * (1 - e);
        path.setAttribute("d", shape(t, t - bulge, 100, 100));
      } else {                          // leaves through the top, centre trailing
        const b = 100 * (1 - e);
        path.setAttribute("d", shape(0, 0, b, b + bulge));
      }
    });
  };
  const setCovered = () => {
    layer.f = { mode: "out", p: 0 };
    layer.k = { mode: "out", p: 0 };
    curtain.classList.add("is-active");
    paint();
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
      gsap.timeline({
        onUpdate: paint,
        onComplete: () => { curtain.classList.remove("is-active"); res(); },
      })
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

  // going to another page (a case study): a soft fade, no curtain, no caption
  const veil = document.createElement("div");
  veil.className = "veil";
  document.body.appendChild(veil);
  function leaveTo(href) {
    if (busy) return;
    busy = true;
    lenis.stop();
    gsap.to(veil, { autoAlpha: 1, duration: 0.55, ease: "power2.inOut", onComplete: () => (window.location.href = href) });
  }
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) { gsap.set(veil, { autoAlpha: 0 }); busy = false; lenis.start(); }
  });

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
      lenis.scrollTo(href, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
      return;
    }
    if (link.hasAttribute("data-soon")) {
      transition(link.dataset.label, "CASE STUDY COMING SOON");
      return;
    }
    if (!href.startsWith("#")) { leaveTo(href); return; }
    transition(link.dataset.label, "", () => {
      lenis.scrollTo(href === "#top" ? 0 : href, { immediate: true, force: true });
      history.replaceState(null, "", href);
    });
  });

  // ---------- split everything up front (hidden under the loader) ----------
  const heroName = splitChars($(".hero__name"));
  const heroUx = splitChars($(".hero__ux"));
  const heroDesigner = splitChars($(".hero__designer"));
  const navLinks = $$(".nav__link");
  const tagline = $$(".hero__tagline .line > span");
  const cta = $(".hero__cta");
  const arrow = $(".hero__scroll");

  gsap.set([...heroName, ...heroUx, ...heroDesigner], { yPercent: 115, rotate: 7, transformOrigin: "0% 100%" });
  gsap.set(navLinks, { yPercent: -120, autoAlpha: 0 });
  gsap.set(tagline, { yPercent: 105 });
  gsap.set([cta, arrow], { autoAlpha: 0, yPercent: 40 });
  gsap.set(".hero__lines", { autoAlpha: 0 });

  /* ------------------------------------------------------------------
   * Preloader → curtain → hero intro
   * ------------------------------------------------------------------ */
  const num = $(".loader__num");
  const counter = { v: 0 };
  const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(2500)]);
  const countDone = new Promise((res) =>
    gsap.timeline({ onComplete: res })
      .fromTo(".loader__top > *", { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, stagger: 0.1, duration: 1 })
      .to(counter, {
        v: 100, duration: 1.9, ease: "power3.inOut",
        onUpdate: () => (num.textContent = Math.round(counter.v)),
      }, 0.1)
      .to(".loader__bar span", { scaleX: 1, duration: 1.9, ease: "power3.inOut" }, 0.1)
  );

  // returning from a case study: skip the counter, lift the curtain straight away
  const returning = sessionStorage.getItem("ld-seen") === "1";
  sessionStorage.setItem("ld-seen", "1");
  if (returning) {
    gsap.set(veil, { autoAlpha: 1 });
    gsap.set(".loader", { autoAlpha: 0 });
  }
  const ready = returning ? fontsReady.then(() => {
    gsap.killTweensOf(counter);
    gsap.set(".loader", { autoAlpha: 0 });
    $(".loader").style.animation = "none";
    return "skip";
  }) : Promise.all([fontsReady, countDone]);

  ready.then(async (mode) => {
    if (mode === "skip") {
      gsap.set(veil, { autoAlpha: 1 });
      ScrollTrigger.refresh();
      const target = location.hash && $(location.hash);
      if (target) lenis.scrollTo(target, { immediate: true, force: true });
      gsap.to(veil, { autoAlpha: 0, duration: 0.7, ease: "power2.out" });
      heroIntro();
      return;
    }
    $(".loader").style.animation = "none";
    await new Promise((res) =>
      gsap.timeline({ onComplete: res })
        .to([".loader__top > *", ".loader__num"], { yPercent: -110, autoAlpha: 0, stagger: 0.05, duration: 0.7, ease: "power3.in" })
        .to(".loader__bar", { scaleX: 0, transformOrigin: "right", duration: 0.6, ease: "power3.in" }, 0)
    );
    setCovered();
    gsap.set(".loader", { autoAlpha: 0 });
    ScrollTrigger.refresh();
    coverOut();
    heroIntro();
  });

  function heroIntro() {
    lines.startIntro();
    gsap.timeline({ delay: 0.35, onComplete: () => lenis.start() })
      .to(".hero__lines", { autoAlpha: 1, duration: 2, ease: "power2.out" }, 0)
      .to(heroName, { yPercent: 0, rotate: 0, stagger: 0.025, duration: 1.3 }, 0.1)
      .to(heroUx, { yPercent: 0, rotate: 0, stagger: 0.06, duration: 1.4 }, 0.25)
      .to(heroDesigner, { yPercent: 0, rotate: 0, stagger: 0.05, duration: 1.4 }, 0.4)
      .to(navLinks, { yPercent: 0, autoAlpha: 1, stagger: 0.07, duration: 1 }, 0.5)
      .to(tagline, { yPercent: 0, stagger: 0.1, duration: 1.1 }, 0.7)
      .to([cta, arrow], { yPercent: 0, autoAlpha: 1, stagger: 0.12, duration: 1.1 }, 0.85)
      .add(() => {
        gsap.to(".hero__scroll img", { yPercent: 14, duration: 1.1, ease: "sine.inOut", yoyo: true, repeat: -1 });
      });
  }

  /* ------------------------------------------------------------------
   * Hero: sticky, the works section slides over it
   * ------------------------------------------------------------------ */
  const hero = $(".hero");
  // the hero is position: sticky in CSS; the works section slides over it
  ScrollTrigger.create({
    trigger: ".works", start: "top top", end: "max",
    onToggle: (self) => lines.setCovered(self.isActive),
  });

  /* ------------------------------------------------------------------
   * Generic reveals
   * ------------------------------------------------------------------ */
  // big headings: characters rise when the heading scrolls in
  $$("[data-scroll-split]").forEach((el) => {
    const chars = splitChars(el);
    gsap.from(chars, {
      yPercent: 115, rotate: 6, transformOrigin: "0% 100%",
      stagger: 0.045, duration: 1.3,
      scrollTrigger: { trigger: el, start: "top 85%" },
    });
  });

  // simple rise + fade, batched so neighbours stagger
  gsap.set("[data-fade]", { autoAlpha: 0, y: 50 });
  ScrollTrigger.batch("[data-fade]", {
    start: "top 90%",
    once: true,
    onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, stagger: 0.1, duration: 1.1, overwrite: true }),
  });

  // rules draw from the left
  $$("[data-rule]").forEach((el) =>
    gsap.from(el, { scaleX: 0, duration: 1.6, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 92%" } })
  );

  // photos: clip wipe + zoom settle, then gentle parallax
  $$("[data-img-reveal]").forEach((fig) => {
    const img = $("img", fig);
    gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 85%" } })
      .fromTo(fig, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "expo.inOut" })
      .from(img, { scale: 1.25, duration: 1.9 }, 0);
  });

  // about photo: tap toggles the big view on touch screens
  const aboutFig = $(".about__photo");
  if (aboutFig) aboutFig.addEventListener("click", () => aboutFig.classList.toggle("is-big"));

  /* ------------------------------------------------------------------
   * Works: image reveals + hover zoom
   * ------------------------------------------------------------------ */
  const cards = $$(".card");
  cards.forEach((card, i) => {
    card.style.setProperty("--i", i);
    const inner = $(".card__inner", card);
    const media = $(".card__media", card);
    const img = $("img", media);

    // entrance
    gsap.timeline({ scrollTrigger: { trigger: card, start: "top 80%" } })
      .fromTo(media, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.inOut" })
      .from(img, { scale: 1.35, duration: 1.8 }, 0)
      .from($$(".card__text > *", card), { y: 50, autoAlpha: 0, stagger: 0.08, duration: 1.1 }, 0.25);


    // hover: the picture grows smoothly
    media.addEventListener("mouseenter", () => gsap.to(img, { scale: 1.12, duration: 0.9, ease: "power3.out", overwrite: "auto" }));
    media.addEventListener("mouseleave", () => gsap.to(img, { scale: 1, duration: 0.9, ease: "power3.out", overwrite: "auto" }));
  });


  // services: lines drift in opposite directions while scrolling
  $$("[data-drift]").forEach((li) => {
    const dir = parseFloat(li.dataset.drift);
    gsap.fromTo($("span", li), { xPercent: -14 * dir }, {
      xPercent: 14 * dir, ease: "none",
      scrollTrigger: { trigger: li, start: "top bottom", end: "bottom top", scrub: 0.8 },
    });
  });

  /* ------------------------------------------------------------------
   * About: heading fills word by word while scrolling, stats count up
   * ------------------------------------------------------------------ */
  const words = splitWords($("[data-words-fill]"));
  gsap.fromTo(words, { opacity: 0.12 }, {
    opacity: 1, stagger: 0.1, ease: "none",
    scrollTrigger: { trigger: "[data-words-fill]", start: "top 85%", end: "bottom 40%", scrub: true },
  });

  $$("[data-count]").forEach((el) => {
    const to = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    const o = { v: 0 };
    el.textContent = "0" + suffix;
    gsap.to(o, {
      v: to, duration: 2, ease: "power3.out",
      onUpdate: () => (el.textContent = Math.round(o.v) + suffix),
      scrollTrigger: { trigger: el, start: "top 88%" },
    });
  });

  /* ------------------------------------------------------------------
   * Marquee: endless, speeds up and skews with scroll velocity
   * ------------------------------------------------------------------ */
  const rows = $$(".marquee__row").map((row) => {
    const track = $(".marquee__track", row);
    const inner = document.createElement("div");
    inner.className = "marquee__inner";
    row.insertBefore(inner, track);
    inner.appendChild(track);
    const copies = Math.max(2, Math.ceil((window.innerWidth * 2) / track.offsetWidth) + 1);
    for (let i = 1; i < copies; i++) {
      const c = track.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      inner.appendChild(c);
    }
    const r = { row, inner, track, dir: parseFloat(row.dataset.dir), x: 0, slow: 1, w: track.offsetWidth };
    r.x = r.dir > 0 ? -r.w / 2 : 0;
    row.addEventListener("mouseenter", () => gsap.to(r, { slow: 0.2, duration: 0.6 }));
    row.addEventListener("mouseleave", () => gsap.to(r, { slow: 1, duration: 0.6 }));
    return r;
  });
  let scrollDir = 1, skew = 0, mqVisible = false;
  window.addEventListener("resize", () => rows.forEach((r) => (r.w = r.track.offsetWidth)));
  new IntersectionObserver(([e]) => (mqVisible = e.isIntersecting)).observe($(".marquee"));
  gsap.ticker.add((time, dt) => {
    const v = lenis.velocity || 0;
    if (Math.abs(v) > 0.5) scrollDir = v > 0 ? 1 : -1;
    lines.setBoost(Math.min(2.5, Math.abs(v) / 18));
    skew += (gsap.utils.clamp(-10, 10, -v * 0.35) - skew) * 0.12;
    if (!mqVisible) return;
    rows.forEach((r) => {
      const w = r.w;
      r.x += r.dir * scrollDir * r.slow * (0.05 + Math.min(1.4, Math.abs(v) * 0.02)) * dt;
      r.x = ((r.x % w) - w) % w; // keep in [-w, 0)
      r.inner.style.transform = `translate3d(${r.x.toFixed(1)}px,0,0) skewX(${skew.toFixed(2)}deg)`;
    });
  });

  /* ------------------------------------------------------------------
   * Expertise: cards rise in when scrolled into view (information only, no hover)
   * ------------------------------------------------------------------ */
  gsap.from(".xcard", {
    y: 120, rotationX: -28, autoAlpha: 0, transformOrigin: "50% 0%",
    stagger: 0.12, duration: 1.4,
    scrollTrigger: { trigger: ".expertise__grid", start: "top 85%" },
  });

  /* ------------------------------------------------------------------
   * Skills: tags pop in
   * ------------------------------------------------------------------ */
  $$(".tags").forEach((list) =>
    gsap.from(list.children, {
      autoAlpha: 0, y: 30, scale: 0.7, stagger: 0.035, duration: 0.9, ease: "back.out(1.8)",
      scrollTrigger: { trigger: list, start: "top 88%" },
    })
  );

  /* ------------------------------------------------------------------
   * Footer: rises from beneath, LET'S TALK assembles with the scroll
   * ------------------------------------------------------------------ */
  gsap.fromTo(".footer__inner", { yPercent: -30 }, {
    yPercent: 0, ease: "none",
    scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true },
  });
  const talk = splitChars($(".footer__talk"));
  gsap.fromTo(talk, { yPercent: 110, rotate: 8, transformOrigin: "0% 100%" }, {
    yPercent: 0, rotate: 0, stagger: 0.06, ease: "power2.out",
    scrollTrigger: { trigger: ".footer__talk", start: "top 95%", end: "bottom 85%", scrub: 0.6 },
  });

  /* ------------------------------------------------------------------
   * Top bar: appears after the hero, hides on scroll down, returns on up
   * ------------------------------------------------------------------ */
  const topbar = $(".topbar");
  let barShown = false;
  const showBar = (on) => {
    if (on === barShown) return;
    barShown = on;
    gsap.to(topbar, { yPercent: on ? 0 : -101, duration: 0.7, ease: on ? "expo.out" : "power3.in", overwrite: true });
  };
  gsap.set(topbar, { y: 0, yPercent: -101 }); // y:0 drops the CSS translate GSAP parsed as px
  ScrollTrigger.create({
    start: () => hero.offsetHeight * 0.9,
    end: "max",
    onUpdate: (self) => showBar(self.isActive && (self.direction < 0 || self.progress > 0.985)),
    onToggle: (self) => !self.isActive && showBar(false),
  });
  gsap.to(".topbar__progress", {
    scaleX: 1, ease: "none",
    scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
  });
  ["works", "about", "skills", "contact"].forEach((id) => {
    const link = $(`.topbar__nav a[href="#${id}"]`);
    ScrollTrigger.create({
      trigger: "#" + id, start: "top 50%", end: "bottom 50%",
      onToggle: (self) => link.classList.toggle("is-active", self.isActive),
    });
  });

  /* ------------------------------------------------------------------
   * Pointer: magnetic buttons + cursor
   * ------------------------------------------------------------------ */
  if (finePointer) {
    $$("[data-magnetic]").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
      });
      el.addEventListener("pointerleave", () => {
        gsap.to(el, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, 0.4)", overwrite: "auto" });
      });
    });

    const cursor = $(".cursor");
    const view = $(".cursor__view");
    const dot = $(".cursor__dot");
    const cx = gsap.quickTo(cursor, "x", { duration: 0.2, ease: "power3" });
    const cy = gsap.quickTo(cursor, "y", { duration: 0.2, ease: "power3" });
    let mode = "";
    window.addEventListener("pointermove", (e) => {
      cx(e.clientX);
      cy(e.clientY);
      const tc = e.target.closest("[data-cursor]");
      const m = tc ? "view" : e.target.closest("a, button") ? "link" : "";
      if (tc) view.textContent = tc.dataset.cursorLabel || "VIEW";
      if (m === mode) return;
      mode = m;
      gsap.to(view, { scale: m === "view" ? 1 : 0, duration: 0.5, ease: m === "view" ? "back.out(1.6)" : "power3.out" });
      gsap.to(dot, { scale: m === "link" ? 2.4 : m === "view" ? 0 : 1, duration: 0.45, ease: "power3.out" });
    });
    document.addEventListener("mouseleave", () => gsap.to(cursor, { autoAlpha: 0, duration: 0.3 }));
    document.addEventListener("mouseenter", () => gsap.to(cursor, { autoAlpha: 1, duration: 0.3 }));
  }

  // layout settles once images arrive
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
