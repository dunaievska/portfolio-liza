/* =====================================================================
   Book transition between the home page and the BookLand case.
   Light and simple: one page closes over the screen from its left edge,
   like a book cover, shows the title, and on the next page it opens
   the same way.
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
    out: { theme: "out", kicker: "( CASE STUDY 04 )", title: "BOOKLAND", sub: "E-BOOKS · AUDIOBOOKS · iOS" },
    home: { theme: "home", kicker: "( BACK TO THE SHELF )", title: "LIZA DUNAIEVSKA", sub: "UX/UI DESIGNER · ALL WORKS" },
  };
  const kill = (n) => n && n.parentNode && n.parentNode.removeChild(n);

  function build(r, state) {
    const fx = document.createElement("div");
    fx.className = `bfx bfx--${r.theme} ${state}`;
    fx.innerHTML = `<i class="bfx__cast"></i><div class="bfx__sheet">
        <div class="bfx__label"><p class="bfx__kicker">${r.kicker}</p><p class="bfx__title">${r.title}</p><p class="bfx__sub"><i></i>${r.sub}<i></i></p></div>
        <i class="bfx__sh"></i></div>`;
    document.body.appendChild(fx);
    const q = (s) => fx.querySelector(s);
    return { fx, sheet: q(".bfx__sheet"), cast: q(".bfx__cast"), sh: q(".bfx__sh"), label: fx.querySelectorAll(".bfx__label > *") };
  }

  /* ---------- leaving: the page closes over the screen ---------- */
  function leave(href, key) {
    if (document.querySelector(".bfx")) return;
    sessionStorage.setItem(KEY, JSON.stringify({ r: key, t: Date.now() }));
    if (key === "home") sessionStorage.setItem("ld-seen", "1");
    const b = build(ROUTES[key], "is-leaving");
    gsap.set(b.label, { autoAlpha: 0, y: 14 });
    gsap.timeline({ onComplete: () => { window.location.href = href; } })
      .fromTo(b.cast, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: "power1.out" }, 0)
      .fromTo(b.sheet, { rotateY: 100 }, { rotateY: 0, duration: 0.8, ease: "power3.inOut" }, 0)
      .fromTo(b.sh, { opacity: 0.5 }, { opacity: 0, duration: 0.8, ease: "power2.in" }, 0)
      .to(b.label, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.06, ease: "power2.out" }, 0.6)
      .to({}, { duration: 0.2 });
  }

  /* ---------- arriving: the page opens and uncovers the new one ---------- */
  function arrive(info) {
    const b = build(ROUTES[info.r], "is-arriving");
    root.classList.remove("bfx-arrive");
    gsap.timeline({ delay: 0.25, onComplete: () => kill(b.fx) })
      .to(b.label, { autoAlpha: 0, y: -10, duration: 0.3, stagger: 0.04, ease: "power2.in" }, 0)
      .to(b.sheet, { rotateY: 100, duration: 1.0, ease: "power3.inOut" }, 0.15)
      .to(b.sh, { opacity: 0.5, duration: 0.6, ease: "power1.in" }, 0.15)
      .to(b.sheet, { autoAlpha: 0, duration: 0.2 }, 0.95)
      .fromTo(b.cast, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.9, ease: "power2.inOut" }, 0.3);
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
    if (!key || window.Wipe) return; // the line wipe handles every page change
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
