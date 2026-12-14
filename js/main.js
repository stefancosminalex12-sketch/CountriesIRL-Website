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
 const year = document.querySelector("#year");
 if (year) year.textContent = String(new Date().getFullYear());
})();
