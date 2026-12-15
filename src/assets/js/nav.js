// Mobile menu toggle. Progressive enhancement: without JavaScript the menu is simply shown.
document.addEventListener("DOMContentLoaded", () => {
  const nav = document.getElementById("topnav");
  if (!nav) return;
  const btn = nav.querySelector(".nav-toggle");
  nav.classList.add("js");
  btn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
  });
});
