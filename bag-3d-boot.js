/**
 * Deferred after-first-paint loader for the PathBridge 3D experience.
 * Avoids blocking FCP/LCP/TBT by checking feature flags lightly and loading
 * WebGL/GSAP modules asynchronously once the page has painted and settled.
 */
(() => {
  const reducedQuery = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedQuery && reducedQuery.matches) return;
  if (!("WebGLRenderingContext" in window)) return;

  function boot3D() {
    import("./bag-3d.js").catch(() => {
      document.documentElement.classList.remove("pb-intro-locked", "pb-3d-ready");
    });
  }

  function scheduleLoad() {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(boot3D, { timeout: 350 });
    } else {
      window.setTimeout(boot3D, 80);
    }
  }

  if (document.readyState === "complete") {
    requestAnimationFrame(() => requestAnimationFrame(scheduleLoad));
  } else {
    window.addEventListener("load", () => {
      requestAnimationFrame(() => requestAnimationFrame(scheduleLoad));
    }, { once: true });
  }
})();
