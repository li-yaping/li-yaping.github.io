/* ==========================================================================
   Homepage Micro-Widgets (assets/js/micro-widgets.js)
   1. Publication Card In-Column Smooth Video Preview + One-Click BibTeX Drawer
   2. Codex Shima Enaga (银喉长尾山雀) Interactive Pet Companion
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ========================================================================
     1. Publication Card Smooth In-Column 16:9 Video Preview
     ======================================================================== */
  function initPaperVideoPreviews() {
    var cards = Array.prototype.slice.call(
      document.querySelectorAll(".paper--has-video[data-paper-card]")
    );
    if (!cards.length || reduceMotion) return;

    cards.forEach(function (card) {
      var teaser = card.querySelector("[data-paper-teaser]");
      var img = teaser ? teaser.querySelector("img") : null;
      var video = card.querySelector("[data-paper-video]");
      if (!teaser || !img || !video) return;

      var primarySrc = teaser.getAttribute("data-video-src") || "";
      var fallbackSrc = teaser.getAttribute("data-video-fallback") || "";
      var initialized = false;
      var triedFallback = false;
      var hoverTimer = null;
      var collapseTimer = null;

      function ensureLoaded() {
        if (initialized || !primarySrc) return;
        initialized = true;
        video.muted = true;
        video.defaultMuted = true;
        video.playsInline = true;
        video.preload = "auto";
        video.src = primarySrc;

        video.addEventListener("error", function () {
          if (!triedFallback && fallbackSrc && video.src.indexOf(fallbackSrc) === -1) {
            triedFallback = true;
            video.src = fallbackSrc;
            video.load();
            if (card.classList.contains("is-previewing")) {
              var p = video.play();
              if (p && p.catch) p.catch(function () {});
            }
          }
        });
      }

      function expandAndPlay() {
        window.clearTimeout(hoverTimer);
        window.clearTimeout(collapseTimer);
        ensureLoaded();

        hoverTimer = window.setTimeout(function () {
          var w = teaser.clientWidth;
          var naturalH = img.offsetHeight || teaser.clientHeight;
          if (w > 0 && naturalH > 0) {
            var targetH = Math.round((w * 9) / 16);
            if (!teaser.style.height) {
              teaser.style.height = naturalH + "px";
              void teaser.offsetHeight;
            }
            teaser.style.height = Math.max(naturalH, targetH) + "px";
          }

          card.classList.add("is-previewing");
          video.muted = true;
          var playPromise = video.play();
          if (playPromise && playPromise.catch) {
            playPromise.catch(function () {});
          }
        }, 55);
      }

      function collapseAndPause() {
        window.clearTimeout(hoverTimer);
        window.clearTimeout(collapseTimer);
        card.classList.remove("is-previewing");

        var naturalH = img.offsetHeight;
        if (naturalH > 0 && teaser.style.height) {
          teaser.style.height = naturalH + "px";
          collapseTimer = window.setTimeout(function () {
            if (!card.classList.contains("is-previewing")) {
              teaser.style.height = "";
            }
          }, 360);
        } else {
          teaser.style.height = "";
        }

        if (initialized && !video.paused) {
          video.pause();
        }
      }

      card.addEventListener("pointerenter", expandAndPlay);
      card.addEventListener("pointerleave", collapseAndPause);
      teaser.addEventListener("focus", expandAndPlay);
      teaser.addEventListener("blur", collapseAndPause);
    });
  }

  /* ========================================================================
     2. Publication One-Click BibTeX Drawer & Clipboard Copy
     ======================================================================== */
  function copyTextRobust(text, onDone) {
    function fallbackCopy() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        if (document.execCommand("copy")) onDone();
      } catch (e) {}
      document.body.removeChild(ta);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone, fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  function initPaperBibtexDrawers() {
    var toggles = Array.prototype.slice.call(document.querySelectorAll("[data-bib-toggle]"));
    if (!toggles.length) return;

    toggles.forEach(function (btn) {
      var targetId = btn.getAttribute("aria-controls");
      var drawer = targetId ? document.getElementById(targetId) : null;
      if (!drawer) return;

      btn.addEventListener("click", function () {
        var willOpen = drawer.hidden;
        drawer.hidden = !willOpen;
        btn.classList.toggle("is-open", willOpen);
        btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });

      var copyBtn = drawer.querySelector("[data-bib-copy]");
      var codeEl = drawer.querySelector("[data-bib-code]");
      if (copyBtn && codeEl) {
        var copyTimer = null;
        copyBtn.addEventListener("click", function () {
          var raw = (codeEl.textContent || "").trim();
          if (!raw) return;
          copyTextRobust(raw, function () {
            window.clearTimeout(copyTimer);
            copyBtn.textContent = "Copied \u2713";
            copyBtn.classList.add("is-copied");
            copyTimer = window.setTimeout(function () {
              copyBtn.textContent = "Copy";
              copyBtn.classList.remove("is-copied");
            }, 1600);
          });
        });
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      toggles.forEach(function (btn) {
        var targetId = btn.getAttribute("aria-controls");
        var drawer = targetId ? document.getElementById(targetId) : null;
        if (drawer && !drawer.hidden) {
          drawer.hidden = true;
          btn.classList.remove("is-open");
          btn.setAttribute("aria-expanded", "false");
        }
      });
    });
  }

  function initAll() {
    initPaperVideoPreviews();
    initPaperBibtexDrawers();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
