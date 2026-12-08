/* =====================================================================
   Book transition between the home page and the BookLand case.
   Leaving: a hardcover rises from the page, the cover swings open on its
   spine, two spreads turn (real screens on the pages) and the camera
   pushes into the last page, which is the colour of the next screen.
   Arriving: that page fills the screen and swings open on its left
   edge, casting a soft shadow on the page it uncovers.
   ===================================================================== */
(() => {
  "use strict";
  const KEY = "ld-book";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap) { root.classList.remove("bfx-arrive"); sessionStorage.removeItem(KEY); return; }

  const page = location.pathname.split("/").pop() || "index.html";
  const onHome = page === "index.html" || page === "";
  const onBk = page === "bookland.html";
  const B = "assets/bookland/";
  const ROUTES = {
    out: {
      theme: "out", kicker: "( CASE STUDY 04 )", title: "BOOKLAND", sub: "E-BOOKS · AUDIOBOOKS · iOS",
      cover: `<span class="bfx__ck">Case study — 04</span><p class="bfx__logo">Book<em>Land</em></p><span class="bfx__rule"></span><span class="bfx__cs">E-books &amp; audiobooks<br>in one app</span><span class="bfx__cf"><b>Liza Dunaievska</b><b>UX/UI</b></span>`,
      pages: [
        { img: `${B}st-audio.webp`, cap: "Listen", word: "Read.", n: 12, phone: true },
        { img: `${B}st-reader.webp`, cap: "Read", word: "Listen.", n: 14, phone: true },
      ],
      last: "BookLand",
    },
    home: {
      theme: "home", kicker: "( BACK TO THE SHELF )", title: "LIZA DUNAIEVSKA", sub: "UX/UI DESIGNER · ALL WORKS",
      cover: `<span class="bfx__ck">Portfolio</span><p class="bfx__logo">Liza<em>.</em></p><span class="bfx__rule"></span><span class="bfx__cs">Selected works<br>UX/UI design</span><span class="bfx__cf"><b>Liza Dunaievska</b><b>04 cases</b></span>`,
      pages: [
        { img: "assets/work-wanderlust.webp", cap: "Wanderlust", word: "Travel.", n: 3 },
        { img: "assets/work-clean-break.webp", cap: "Clean Break", word: "Breathe.", n: 5 },
      ],
      last: "Liza Dunaievska",
    },
  };
  const kill = (n) => n && n.parentNode && n.parentNode.removeChild(n);
  const chars = (t) => [...t].map((ch) => (ch === " " ? "<span>&nbsp;</span>" : `<span>${ch}</span>`)).join("");
  const labelHTML = (r) => `<div class="bfx__label"><p class="bfx__kicker">${r.kicker}</p><p class="bfx__title">${chars(r.title)}</p><p class="bfx__sub"><i></i>${r.sub}<i></i></p></div>`;

  // a right-hand page with a screen and caption; its back is an editorial left-hand page
  const leaf = (p, i, r) => `<div class="bfx__leaf">
      <div class="bfx__face bfx__face--r"><span class="bfx__pk">( 0${i + 1} )</span><figure class="bfx__fig${p.phone ? " is-phone" : ""}"><img src="${p.img}" alt=""></figure><span class="bfx__pc">${p.cap}</span><span class="bfx__pn">${p.n}</span><i class="bfx__sh"></i></div>
      <div class="bfx__face bfx__face--l"><span class="bfx__pk">${r.title}</span><p class="bfx__word">${p.word}</p><span class="bfx__lines"></span><span class="bfx__pn">${p.n - 1}</span><i class="bfx__sh"></i></div>
    </div>`;

  // warm the cache so the pages are never blank
  const preload = (key) => ROUTES[key].pages.forEach((p) => { const im = new Image(); im.src = p.img; });

  /* ---------- leaving ---------- */
  function leave(href, key) {
    if (document.querySelector(".bfx")) return;
    sessionStorage.setItem(KEY, JSON.stringify({ r: key, t: Date.now() }));
    if (key === "home") sessionStorage.setItem("ld-seen", "1");
    const r = ROUTES[key];
    const fx = document.createElement("div");
    fx.className = `bfx bfx--${r.theme} is-leaving`;
    fx.innerHTML = `<i class="bfx__dim"></i>
      <div class="bfx__stage"><i class="bfx__floor"></i><div class="bfx__book">
        <i class="bfx__backc"></i><i class="bfx__edge"></i>
        <div class="bfx__last"><span class="bfx__pk">( 0${r.pages.length + 1} )</span><p>${r.last}</p></div>
        ${r.pages.map((p, i) => leaf(p, i, r)).reverse().join("")}
        <div class="bfx__cover"><div class="bfx__front">${r.cover}<i class="bfx__shine"></i></div><div class="bfx__inside"><i class="bfx__sh"></i></div></div>
      </div></div>
      <i class="bfx__ink"></i>${labelHTML(r)}`;
    document.body.appendChild(fx);
    const $ = (s) => fx.querySelector(s);
    const book = $(".bfx__book"), floor = $(".bfx__floor");
    const W = window.innerWidth, H = window.innerHeight;
    const bh = Math.min(H * 0.6, W * 0.62);
    const bw = bh * 0.68;
    fx.style.setProperty("--bw", `${bw}px`);
    fx.style.setProperty("--bh", `${bh}px`);
    // first page on top, just under the cover
    const leaves = [...fx.querySelectorAll(".bfx__leaf")].reverse();
    leaves.forEach((l, k) => gsap.set(l, { z: 3 - k }));
    gsap.set($(".bfx__cover"), { z: 5 });
    const label = $(".bfx__label");
    const tchars = label.querySelectorAll(".bfx__title span");
    gsap.set(tchars, { yPercent: 110 });
    gsap.set(label.querySelectorAll(".bfx__kicker, .bfx__sub"), { autoAlpha: 0, y: 8 });
    // push into the right-hand (last) page until it covers the screen
    const s = Math.max(W / bw, H / bh) * 1.12;
    // a turned page lands on top of the left-hand stack
    const turn = (tl, el, at, d, k) => {
      tl.to(el, { rotateY: -180, z: 6 + k, duration: d, ease: "power2.inOut" }, at)
        .fromTo(el.querySelector(".bfx__face--r .bfx__sh"), { autoAlpha: 0 }, { autoAlpha: 0.55, duration: d * 0.5, ease: "power1.in" }, at)
        .fromTo(el.querySelector(".bfx__face--l .bfx__sh"), { autoAlpha: 0.55 }, { autoAlpha: 0, duration: d * 0.5, ease: "power1.out" }, at + d * 0.5);
    };
    const tl = gsap.timeline({ onComplete: () => { window.location.href = href; } })
      .fromTo($(".bfx__dim"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.55, ease: "power2.out" }, 0)
      // the closed book rises and settles, turned a little to show its pages
      .fromTo(book, { y: H * 0.3, rotateX: 28, rotateY: -32, rotateZ: -5, scale: 0.72, autoAlpha: 0 },
        { y: 0, rotateX: 6, rotateY: -20, rotateZ: 0, scale: 1, autoAlpha: 1, duration: 0.85, ease: "power3.out" }, 0)
      .fromTo(floor, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.85, ease: "power3.out" }, 0)
      .fromTo($(".bfx__shine"), { xPercent: -120 }, { xPercent: 120, duration: 0.8, ease: "power2.inOut" }, 0.3)
      // it squares up and the cover swings open on the spine
      .to(book, { x: bw / 2, rotateX: 0, rotateY: 0, duration: 0.85, ease: "power3.inOut" }, 0.75)
      .to(floor, { x: bw / 2, scaleX: 1.9, duration: 0.85, ease: "power3.inOut" }, 0.75)
      .to($(".bfx__cover"), { rotateY: -180, z: 0, duration: 0.85, ease: "power2.inOut" }, 0.8)
      .fromTo($(".bfx__inside .bfx__sh"), { autoAlpha: 0.6 }, { autoAlpha: 0, duration: 0.45 }, 1.2);
    // the spreads turn
    leaves.forEach((l, k) => turn(tl, l, 1.35 + k * 0.3, 0.7, k));
    const tz = 1.35 + leaves.length * 0.3 + 0.25;
    // push into the last page; it is already the colour of what comes next
    tl.to(floor, { autoAlpha: 0, duration: 0.3 }, tz)
      .to(book, { x: (bw * (1 - s)) / 2, scale: s, duration: 0.75, ease: "power3.in" }, tz)
      .to(fx.querySelectorAll(".bfx__last > *"), { autoAlpha: 0, duration: 0.3 }, tz + 0.2)
      .fromTo($(".bfx__ink"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15, ease: "none" }, tz + 0.45)
      .to(label.querySelector(".bfx__kicker"), { autoAlpha: 1, y: 0, duration: 0.45 }, tz + 0.6)
      .to(tchars, { yPercent: 0, duration: 0.7, stagger: 0.03, ease: "expo.out" }, tz + 0.6)
      .to(label.querySelector(".bfx__sub"), { autoAlpha: 1, y: 0, duration: 0.45 }, tz + 0.8)
      .to({}, { duration: 0.15 });
  }

  /* ---------- arriving: the page turns over and uncovers the new one ---------- */
  function arrive(info) {
    const r = ROUTES[info.r];
    const fx = document.createElement("div");
    fx.className = `bfx bfx--${r.theme} is-arriving`;
    fx.innerHTML = `<i class="bfx__cast"></i><div class="bfx__sheet">${labelHTML(r)}<i class="bfx__curl"></i><i class="bfx__sh"></i></div>`;
    document.body.appendChild(fx);
    root.classList.remove("bfx-arrive");
    const $ = (s) => fx.querySelector(s);
    gsap.timeline({ delay: 0.3, onComplete: () => kill(fx) })
      // swings away from us on its left edge, like a cover being opened
      .to($(".bfx__sheet"), { rotateY: 100, duration: 1.2, ease: "power3.inOut" }, 0.1)
      .to($(".bfx__sheet"), { autoAlpha: 0, duration: 0.2 }, 1.05)
      .fromTo($(".bfx__curl"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: "power1.out" }, 0.1)
      .fromTo($(".bfx__sheet .bfx__sh"), { autoAlpha: 0 }, { autoAlpha: 0.5, duration: 0.7, ease: "power1.in" }, 0.15)
      .fromTo($(".bfx__cast"), { autoAlpha: 1 }, { autoAlpha: 0, duration: 1.2, ease: "power2.inOut" }, 0.3)
      .to(fx.querySelectorAll(".bfx__kicker, .bfx__sub"), { autoAlpha: 0, duration: 0.35 }, 0.1);
  }

  const stored = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  let info = null;
  try { info = stored && JSON.parse(stored); } catch (e) { info = null; }
  if (info && Date.now() - info.t < 15000 && ROUTES[info.r] && ((info.r === "out" && onBk) || (info.r === "home" && onHome))) arrive(info);
  else root.classList.remove("bfx-arrive");

  if (onHome || onBk) window.addEventListener("load", () => setTimeout(() => preload(onHome ? "out" : "home"), 1500));

  window.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank") return;
    const href = a.getAttribute("href");
    const file = href.split("#")[0];
    let key = null;
    if (onHome && file === "bookland.html") key = "out";
    else if (onBk && (file === "index.html" || file === "./" || file === "/")) key = "home";
    if (!key) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    leave(href, key);
  }, true);

  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.querySelectorAll(".bfx").forEach(kill);
    root.classList.remove("bfx-arrive");
  });
})();
