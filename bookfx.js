/* =====================================================================
   Book transition between the home page and the BookLand case.
   Leaving: a closed book flies up to the camera, the cover swings open,
   the pages riffle past and we dive into the spread.
   Arriving: the new page sits behind the two covers of an open book;
   they swing apart from the spine and reveal it.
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
  const ROUTES = {
    out: { kicker: "( CHAPTER 04 )", title: "BOOKLAND", sub: "E-BOOKS · AUDIOBOOKS", logo: "Book<em>Land</em>", tag: "READ &amp; LISTEN" },
    home: { kicker: "( BACK TO THE SHELF )", title: "LIZA DUNAIEVSKA", sub: "ALL WORKS", logo: "Liza<em>.</em>", tag: "PORTFOLIO" },
  };
  const kill = (n) => n && n.parentNode && n.parentNode.removeChild(n);
  const chars = (t) => [...t].map((ch) => (ch === " " ? "<span>&nbsp;</span>" : `<span>${ch}</span>`)).join("");
  const labelHTML = (r) => `<div class="bfx__label"><p class="bfx__kicker">${r.kicker}</p><p class="bfx__title">${chars(r.title)}</p><p class="bfx__sub"><i></i>${r.sub}<i></i></p></div>`;
  const leaf = (n) => `<div class="bfx__leaf" style="--i:${n}"><i class="bfx__lf"><b></b></i><i class="bfx__lb"><b></b></i></div>`;

  /* ---------- leaving ---------- */
  function leave(href, key) {
    if (document.querySelector(".bfx")) return;
    sessionStorage.setItem(KEY, JSON.stringify({ r: key, t: Date.now() }));
    if (key === "home") sessionStorage.setItem("ld-seen", "1");
    const r = ROUTES[key];
    const fx = document.createElement("div");
    fx.className = "bfx is-leaving";
    fx.innerHTML = `<i class="bfx__dim"></i>
      <div class="bfx__stage"><div class="bfx__book">
        <i class="bfx__back"></i>
        <div class="bfx__block"><i class="bfx__text"></i></div>
        ${[0, 1, 2, 3, 4, 5].map(leaf).join("")}
        <div class="bfx__cover"><div class="bfx__front"><small>( CASE STUDY )</small><p class="bfx__logo">${r.logo}</p><span class="bfx__tag">${r.tag}</span><i class="bfx__shine"></i></div><i class="bfx__inside"></i></div>
      </div></div>
      <i class="bfx__ink"></i>${labelHTML(r)}`;
    document.body.appendChild(fx);
    const book = fx.querySelector(".bfx__book");
    const W = window.innerWidth, H = window.innerHeight;
    const bh = Math.min(H * 0.62, W * 0.62);
    const bw = bh * 0.7;
    fx.style.setProperty("--bw", `${bw}px`);
    fx.style.setProperty("--bh", `${bh}px`);
    const label = fx.querySelector(".bfx__label");
    gsap.set(label.querySelectorAll(".bfx__title span"), { yPercent: 115 });
    gsap.set(label.querySelectorAll(".bfx__kicker, .bfx__sub"), { autoAlpha: 0 });
    const leaves = [...fx.querySelectorAll(".bfx__leaf")];
    const zoom = (Math.max(W / (bw * 2), H / bh)) * 2.4;
    gsap.timeline({ onComplete: () => { window.location.href = href; } })
      .fromTo(fx.querySelector(".bfx__dim"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: "power2.out" }, 0)
      // the closed book flies up and turns to face us
      .fromTo(book, { y: H * 0.75, rotateX: 50, rotateY: -35, rotateZ: -12, scale: 0.55 },
        { y: 0, rotateX: 8, rotateY: -16, rotateZ: 0, scale: 1, duration: 0.85, ease: "expo.out" }, 0)
      .fromTo(fx.querySelector(".bfx__shine"), { xPercent: -130 }, { xPercent: 130, duration: 0.7, ease: "power2.inOut" }, 0.35)
      // it opens: the cover swings over, the spread slides to the middle
      .to(book, { x: bw / 2, rotateX: 0, rotateY: 0, duration: 0.8, ease: "power3.inOut" }, 0.75)
      .to(fx.querySelector(".bfx__cover"), { rotateY: -178, duration: 0.85, ease: "power3.inOut" }, 0.75)
      // the pages riffle past
      .to(leaves, { rotateY: -176, duration: 0.55, stagger: 0.07, ease: "power2.inOut" }, 1.05)
      // we dive into the page
      .set(fx.querySelector(".bfx__front"), { autoAlpha: 0 }, 1.6)
      .set(fx.querySelector(".bfx__dim"), { backdropFilter: "none", webkitBackdropFilter: "none" }, 1.6)
      .to(book, { scale: zoom, duration: 0.8, ease: "power3.in" }, 1.55)
      .fromTo(fx.querySelector(".bfx__ink"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: "power2.in" }, 1.95)
      .to(label.querySelector(".bfx__kicker"), { autoAlpha: 1, duration: 0.5 }, 2.15)
      .to(label.querySelectorAll(".bfx__title span"), { yPercent: 0, duration: 0.8, stagger: 0.035, ease: "expo.out" }, 2.15)
      .to(label.querySelector(".bfx__sub"), { autoAlpha: 1, duration: 0.5 }, 2.4)
      .to({}, { duration: 0.3 });
  }

  /* ---------- arriving: the covers swing open from the spine ---------- */
  function arrive(info) {
    const r = ROUTES[info.r];
    const fx = document.createElement("div");
    fx.className = "bfx is-arriving";
    fx.innerHTML = `<div class="bfx__doors"><i class="bfx__door bfx__door--l"><b></b></i><i class="bfx__door bfx__door--r"><b></b></i><i class="bfx__spine"></i></div>${labelHTML(r)}`;
    document.body.appendChild(fx);
    root.classList.remove("bfx-arrive");
    const L = fx.querySelector(".bfx__door--l"), R = fx.querySelector(".bfx__door--r");
    gsap.timeline({ delay: 0.35, onComplete: () => kill(fx) })
      .to(fx.querySelectorAll(".bfx__kicker, .bfx__sub"), { autoAlpha: 0, y: -10, duration: 0.4, ease: "power2.in" }, 0)
      .to(fx.querySelectorAll(".bfx__title span"), { yPercent: -115, duration: 0.5, stagger: 0.025, ease: "power3.in" }, 0)
      .fromTo(fx.querySelector(".bfx__spine"), { scaleY: 0 }, { scaleY: 1, duration: 0.5, ease: "expo.out" }, 0.35)
      .to(L, { rotateY: 105, duration: 1.25, ease: "power3.inOut" }, 0.6)
      .to(R, { rotateY: -105, duration: 1.25, ease: "power3.inOut" }, 0.6)
      .to(fx.querySelectorAll(".bfx__door b"), { autoAlpha: 1, duration: 1.0, ease: "power2.in" }, 0.6)
      .to(fx.querySelector(".bfx__spine"), { autoAlpha: 0, duration: 0.4 }, 0.9)
      .to(fx.querySelector(".bfx__doors"), { autoAlpha: 0, duration: 0.3 }, 1.6);
  }

  const stored = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  let info = null;
  try { info = stored && JSON.parse(stored); } catch (e) { info = null; }
  if (info && Date.now() - info.t < 15000 && ROUTES[info.r] && ((info.r === "out" && onBk) || (info.r === "home" && onHome))) arrive(info);
  else root.classList.remove("bfx-arrive");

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
