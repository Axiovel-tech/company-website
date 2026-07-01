/* ===================================================================
   Axiovel — shared behaviour: nav scroll state, mobile menu,
   reveal-on-scroll. Page animations live in their own files.
   =================================================================== */

(function () {
  "use strict";

  window.AXIO = window.AXIO || {};
  AXIO.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- nav ---------------- */

  var nav = document.querySelector(".nav");
  var toggle = document.getElementById("nav-toggle");
  var links = document.getElementById("nav-links");

  function onScroll() {
    nav.classList.toggle("scrolled", window.scrollY > 10);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------------- reveal on scroll ---------------- */

  var revealEls = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window && !AXIO.reduceMotion) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------------- canvas helper ---------------- */

  // Sizes a canvas to its CSS box (devicePixelRatio-aware) and re-runs
  // `relayout` on resize. Returns a state object with current w/h.
  AXIO.fitCanvas = function (canvas, relayout) {
    var state = { w: 0, h: 0, dpr: 1 };
    function fit() {
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.w = canvas.clientWidth;
      state.h = canvas.clientHeight;
      canvas.width = state.w * state.dpr;
      canvas.height = state.h * state.dpr;
      canvas.getContext("2d").setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      if (relayout) relayout(state);
    }
    var timer;
    window.addEventListener("resize", function () {
      clearTimeout(timer);
      timer = setTimeout(fit, 150);
    });
    fit();
    return state;
  };
})();
