(() => {
 const menu = document.querySelector(".menu"), nav = document.querySelector("#nav");
 if (menu && nav) {
  menu.onclick = () => {
   const open = menu.getAttribute("aria-expanded") === "true";
   menu.setAttribute("aria-expanded", String(!open));
   nav.classList.toggle("open", !open);
  };
  nav.querySelectorAll("a").forEach((a) => a.onclick = () => {
   nav.classList.remove("open");
   menu.setAttribute("aria-expanded", "false");
  });
  document.addEventListener("keydown", (event) => {
   if (event.key !== "Escape" || menu.getAttribute("aria-expanded") !== "true") return;
   nav.classList.remove("open");
   menu.setAttribute("aria-expanded", "false");
  });
 }
 const carousel = document.querySelector("#home-slideshow");
 if (carousel) {
  const slides = [...carousel.querySelectorAll(".home-slide")];
  const dots = [...carousel.querySelectorAll(".dot")];
  const current = carousel.querySelector("#current");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let active = 0, timer = 0, hovering = false;
  const stop = () => { window.clearTimeout(timer); timer = 0; };
  const show = (index) => {
   active = (index + slides.length) % slides.length;
   slides.forEach((slide, i) => {
    const selected = i === active;
    slide.classList.toggle("is-active", selected);
    slide.setAttribute("aria-hidden", String(!selected));
    slide.inert = !selected;
   });
   dots.forEach((dot, i) => {
    const selected = i === active;
    dot.classList.toggle("active", selected);
    dot.setAttribute("aria-pressed", String(selected));
   });
   if (current) current.textContent = String(active + 1).padStart(2, "0");
  };
  const start = () => {
   stop();
   if (slides.length > 1 && !motion.matches && !hovering && !document.hidden) {
    timer = window.setTimeout(() => { show(active + 1); start(); }, 4000);
   }
  };
  const change = (index) => { show(index); start(); };
  if (slides.length) {
   show(0);
   const previous = carousel.querySelector(".prev");
   const next = carousel.querySelector(".next");
   if (previous) previous.addEventListener("click", () => change(active - 1));
   if (next) next.addEventListener("click", () => change(active + 1));
   dots.forEach((dot, i) => dot.addEventListener("click", () => change(i)));
   carousel.addEventListener("mouseenter", () => { hovering = true; stop(); });
   carousel.addEventListener("mouseleave", () => { hovering = false; start(); });
   carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") { event.preventDefault(); change(active - 1); }
    if (event.key === "ArrowRight") { event.preventDefault(); change(active + 1); }
   });
   let touchStart = null;
   carousel.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") touchStart = event.clientX;
   });
   carousel.addEventListener("pointerup", (event) => {
    if (touchStart === null) return;
    const delta = event.clientX - touchStart;
    touchStart = null;
    if (Math.abs(delta) > 40) change(active + (delta < 0 ? 1 : -1));
   });
   carousel.addEventListener("pointercancel", () => { touchStart = null; });
   document.addEventListener("visibilitychange", start);
   motion.addEventListener("change", start);
   start();
  }
 }
 const year = document.querySelector("#year");
 if (year) year.textContent = String(new Date().getFullYear());
})();
