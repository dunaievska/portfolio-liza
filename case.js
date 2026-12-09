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

  // the same living lines as on the home hero, drawn over the title area
  const lineCanvas = $(".cs-hero__lines");
  const lines = lineCanvas && window.HeroLines
    ? window.HeroLines(lineCanvas, $(".cs-hero"), { top: 30, span: 1060, alpha: 0.55 })
    : null;

  // tall boards start half-open; the button shows the rest
  $$("[data-more]").forEach((box) => {
    const btn = $(".cs-more__btn", box);
    if (btn) btn.addEventListener("click", () => {
      box.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  });


  // charts: bars grow when they come into view
  (() => {
    const els = document.querySelectorAll("[data-bars]");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("is-in")); return; }
    const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("is-in"); io.unobserve(x.target); } }), { threshold: 0.3 });
    els.forEach((e) => io.observe(e));
  })();


  // hero numbers count up
  (() => {
    const els = document.querySelectorAll("[data-count]");
    if (!els.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    els.forEach((el) => { el.textContent = "0"; });
    setTimeout(() => els.forEach((el) => {
      const to = +el.dataset.count, t0 = performance.now(), d = 900 + Math.min(to, 8) * 120;
      const step = (t) => { const p = Math.min(1, (t - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), 900);
  })();

  if (!motion) {
    root.classList.remove("js-anim");
    curtain.classList.remove("is-active");
    document.querySelector(".veil").classList.remove("is-boot");
    $$("a[data-soon]").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));
    if (lines) lines.startIntro();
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
  // lines ripple a little more while the page is moving
  if (lines) lenis.on("scroll", (l) => lines.setBoost(Math.min(2.5, Math.abs(l.velocity || 0) / 18)));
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
    await Wipe.cover();
    if (action && action() === false) return; // leaving the page
    await wait(180);
    await Wipe.reveal();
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
    Wipe.mark();
    Wipe.cover().then(() => (window.location.href = href));
  }

  // coming back with the browser's back button: never stay covered
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) { curtain.classList.remove("is-active"); Wipe.clear(); gsap.set(veil, { autoAlpha: 0 }); busy = false; lenis.start(); }
  });

  /* ---------- entrance: a soft fade, then the project info settles in ---------- */
  gsap.set("[data-intro]", { autoAlpha: 0, y: 24 });
  gsap.set($$("[data-intro-card]"), { autoAlpha: 0, y: 60 });
  gsap.set($$(".cs-hero__copy > *"), { autoAlpha: 0, y: 30 });
  const wiped = Wipe.arrived();
  gsap.set(veil, { autoAlpha: 1 });
  veil.classList.remove("is-boot");
  const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(1200)]);
  fontsReady.then(() => {
    ScrollTrigger.refresh();
    if (lines) lines.startIntro();
    if (wiped) { gsap.set(veil, { autoAlpha: 0 }); Wipe.reveal(true); }
    gsap.timeline({ onComplete: () => lenis.start() })
      .to(veil, { autoAlpha: 0, duration: wiped ? 0.01 : 0.8, ease: "power2.out" }, 0)
      .to("[data-intro]", { autoAlpha: 1, y: 0, duration: 1 }, 0.2)
      .to($$("[data-intro-card]"), { autoAlpha: 1, y: 0, duration: 1.3 }, 0.3)
      .from($$(".cs-hero__visual"), { scale: 1.08, duration: 1.8 }, 0.3)
      .to($$(".cs-hero__copy > *"), { autoAlpha: 1, y: 0, stagger: 0.08, duration: 1 }, 0.6);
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

  /* ---------- onboarding: each step is its own phone, it lifts under the cursor ---------- */
  $$("[data-ob]").forEach((fig) => {
    const phones = $$(".ob__ph", fig);
    const rest = "drop-shadow(0px 0px 0px rgba(10,60,52,0)) brightness(1)";
    gsap.set(phones, { filter: rest });
    gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 85%" } })
      .fromTo(fig, { clipPath: "inset(100% 0% 0% 0% round 20px)" }, { clipPath: "inset(0% 0% 0% 0% round 20px)", duration: 1.4, ease: "expo.inOut" })
      // a quiet hint that the steps are alive: 01, 02, 03 rise one after another
      .add(phones.map((p, i) => gsap.timeline({ delay: i * 0.22 })
        .to(p, { scale: 1.07, y: -10, duration: 0.5, ease: "power2.out" })
        .to(p, { scale: 1, y: 0, duration: 0.8, ease: "power2.inOut" })), "-=0.2");

    const lift = (on) => {
      phones.forEach((p) => {
        const me = p === on;
        gsap.set(p, { zIndex: me ? 3 : on ? 1 : "" });
        gsap.to(p, {
          scale: me ? 1.16 : 1, y: me ? -12 : 0,
          filter: me ? "drop-shadow(0px 30px 36px rgba(10,60,52,0.38)) brightness(1)"
            : on ? "drop-shadow(0px 0px 0px rgba(10,60,52,0)) brightness(0.9)" : rest,
          duration: me ? 0.7 : 0.6, ease: me ? "expo.out" : "power3.out", overwrite: "auto",
        });
      });
    };
    phones.forEach((p) => {
      p.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && lift(p));
      // on touch a tap toggles the step
      p.addEventListener("click", () => {
        if (finePointer) return;
        const on = !p.dataset.on;
        phones.forEach((q) => (q.dataset.on = ""));
        if (on) p.dataset.on = "1";
        lift(on ? p : null);
      });
    });
    fig.addEventListener("pointerleave", () => { lift(null); phones.forEach((q) => (q.dataset.on = "")); });
  });

  /* ---------- final design: layered scenes with depth ----------
     Each phone and card sits in three nested layers:
     .ly follows the scroll (parallax by depth), .lm follows the mouse,
     the item itself plays its entrance, then floats gently. */
  const num = (el, name) => parseFloat(el.style.getPropertyValue(name)) || 0;

  $$("[data-scene]").forEach((fig, n) => {
    const stage = fig.dataset.scene === "stage";
    const fw = stage ? 1360 : 670;
    const k = () => fig.offsetWidth / fw;
    const layers = $$(".ly", fig);
    const phones = $$(".ph", fig);
    const items = $$(".mc, .mpill", fig);
    const rings = $$(".sc-ring", fig);
    const glows = $$(".sc-glow", fig);
    const centre = stage ? 680 : 335;

    // the whole stage opens out of a smaller rounded card as it scrolls in
    if (stage) {
      gsap.fromTo(fig, { scale: 0.86, borderRadius: 64 }, {
        scale: 1, borderRadius: 20, ease: "none",
        scrollTrigger: { trigger: fig, start: "top bottom", end: "top 25%", scrub: 0.8 },
      });
    }

    // entrance
    gsap.set(phones, { transformPerspective: 1400 });
    const floats = [];
    const tl = gsap.timeline({
      paused: true,
      defaults: { ease: "expo.out" },
      onComplete: () => {
        // idle life: cards bob on their own rhythm, phones breathe slower
        items.forEach((el, i) => floats.push(gsap.to(el, {
          y: () => -(7 + (i % 3) * 3) * k(), duration: 2.2 + i * 0.37, ease: "sine.inOut", yoyo: true, repeat: -1,
        })));
        phones.forEach((el, i) => floats.push(gsap.to(el, {
          y: () => -5 * k(), duration: 3.2 + i * 0.45, ease: "sine.inOut", yoyo: true, repeat: -1, delay: i * 0.2,
        })));
      },
    });
    tl.from(glows, { autoAlpha: 0, scale: 0.6, duration: 2.2, stagger: 0.1 }, 0)
      .from(rings, { autoAlpha: 0, scale: 0.7, duration: 2.2, stagger: 0.08 }, 0);

    if (stage) {
      // the centre phone rises first, the others fan out from behind it
      const order = [phones[4], [phones[2], phones[3]], [phones[0], phones[1]]];
      tl.from(order[0], { y: () => 260 * k(), scale: 0.9, autoAlpha: 0, duration: 1.6 }, 0.1);
      order.slice(1).forEach((pair, step) => {
        tl.from(pair, {
          x: (i, el) => (centre - num(el, "--cx")) * k() * 0.92,
          y: () => 70 * k(),
          rotation: 0, scale: 0.82, autoAlpha: 0, duration: 1.7, ease: "expo.out",
        }, 0.45 + step * 0.22);
      });
    } else {
      // one phone swings up in 3D from below the frame
      tl.from(phones, {
        y: () => 320 * k(), rotationX: 32, rotation: 0, scale: 0.88, autoAlpha: 0,
        transformOrigin: "50% 100%", duration: 1.8,
      }, 0.1);
    }
    tl.from(items, {
      autoAlpha: 0, scale: 0.55, y: () => 40 * k(), duration: 1.1, ease: "back.out(1.7)", stagger: 0.12,
    }, stage ? 1 : 0.7);

    ScrollTrigger.create({ trigger: fig, start: "top 78%", once: true, onEnter: () => tl.delay(stage ? 0 : (n % 2) * 0.15).play() });
    // nothing loops while the scene is off screen
    ScrollTrigger.create({
      trigger: fig, start: "top bottom", end: "bottom top",
      onToggle: (s) => floats.forEach((t) => (s.isActive ? t.resume() : t.pause())),
    });

    // scroll parallax: deeper layers travel further
    layers.forEach((ly) => {
      const d = parseFloat(ly.dataset.depth) || 1;
      gsap.fromTo(ly, { y: () => d * 34 * k() }, {
        y: () => -d * 34 * k(), ease: "none",
        scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: 0.6, invalidateOnRefresh: true },
      });
    });

    if (!finePointer) return;

    // mouse parallax + hover lift
    const moves = layers.map((ly) => {
      const lm = $(".lm", ly);
      const d = parseFloat(ly.dataset.depth) || 1;
      return { d, x: gsap.quickTo(lm, "x", { duration: 1.1, ease: "power3" }), y: gsap.quickTo(lm, "y", { duration: 1.1, ease: "power3" }) };
    });
    fig.addEventListener("pointermove", (e) => {
      const r = fig.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      moves.forEach((m) => { m.x(nx * m.d * 30 * k()); m.y(ny * m.d * 22 * k()); });
    });
    fig.addEventListener("pointerleave", () => moves.forEach((m) => { m.x(0); m.y(0); }));

    layers.forEach((ly) => {
      const lm = $(".lm", ly);
      const hit = $(".ph, .mc, .mpill", ly);
      const isPhone = hit.classList.contains("ph");
      const base = isPhone ? "" : 6; // cards always float above the phones
      gsap.set(ly, { zIndex: base });
      hit.addEventListener("pointerenter", () => {
        gsap.set(ly, { zIndex: isPhone ? 5 : 7 });
        gsap.to(lm, { scale: isPhone ? 1.07 : 1.1, duration: 0.8, ease: "expo.out", overwrite: "auto" });
      });
      hit.addEventListener("pointerleave", () => {
        gsap.to(lm, { scale: 1, duration: 0.7, ease: "power3.out", overwrite: "auto", onComplete: () => gsap.set(ly, { zIndex: base }) });
      });
    });
  });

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
  const hero = $(".cs-hero") || $("[data-hero]");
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
