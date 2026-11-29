/**
 * PathBridge 3D Student Backpack Experience (WebGL / Three.js + GSAP ScrollTrigger).
 * Purely additive, lazily loaded after first paint, with reduced-motion and WebGL fallbacks.
 */

export const BAG_3D_CONFIG = {
  enabled: true,
  features: {
    intro: true,
    scrollBag: true,
    sectionTransitions: true,
    heroFloaters: true,
    cardTilt: true,
    bridgeMotif: true,
    saveDrop: true,
    profileReactions: true,
    readyCelebration: true,
    dashboardSpotlight: true,
  },
  intro: {
    duration: 2.2,
    skipLabel: "Skip intro",
    storageKey: "pathbridge-intro-seen",
    items: ["Scholarship", "Internship", "Competition", "Learning program"],
  },
  transition: {
    durationMs: 520,
  },
  parallax: {
    heroStrength: 0.22,
    floaterStrength: 0.24,
    bagTiltStrength: 0.16,
    cardTiltMaxDeg: 5,
  },
  colors: {
    light: {
      background: "#faf8f3",
      halo: "#e3eee7",
      bag: "#165e50",
      bagTrim: "#0f4238",
      lining: "#f5ecda",
      liningGlow: "#f5d79c",
      brass: "#c99b42",
      leather: "#c67c44",
      patch: "#efe8d8",
      shadowTint: "#122422",
      itemPaper: "#f7f1e3",
      itemCard: "#f7fbff",
      itemScholarship: "#0f5c4d",
      itemInternship: "#1d4e89",
      itemCompetition: "#d99226",
      itemLearning: "#683e87",
      lightKey: "#fff9ed",
      lightFill: "#d5ebe4",
      lightRim: "#e8f3ee",
      floaterOpacity: 0.34,
    },
    dark: {
      background: "#0e2220",
      halo: "#173a35",
      bag: "#1f7a68",
      bagTrim: "#12493f",
      lining: "#e7d8bc",
      liningGlow: "#72dbc0",
      brass: "#e3b75c",
      leather: "#cf874f",
      patch: "#ede6d6",
      shadowTint: "#050d0c",
      itemPaper: "#ede7d8",
      itemCard: "#213f59",
      itemScholarship: "#6be2bc",
      itemInternship: "#96c8ff",
      itemCompetition: "#f7cd7c",
      itemLearning: "#dfc0f7",
      lightKey: "#f4fbf8",
      lightFill: "#2c6b5d",
      lightRim: "#6be2bc",
      floaterOpacity: 0.28,
    },
  },
  mobile: {
    breakpoint: 767,
    introDuration: 1.7,
    items: ["Scholarship", "Competition"],
    shadows: false,
    maxDpr: 2.5,
    maxRenderPixels: 2_500_000,
  },
};

if (typeof window !== "undefined") {
  window.PATHBRIDGE_3D_CONFIG = BAG_3D_CONFIG;
}

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import gsap from "gsap";
import {
  createBackpackRig,
  createOpportunityItems,
  createHeroFloaters,
} from "./bag-3d-models.js";

let ScrollTriggerPlugin = null;
let scrollTriggerPromise = null;
async function ensureScrollTrigger() {
  if (ScrollTriggerPlugin) return ScrollTriggerPlugin;
  if (!scrollTriggerPromise) {
    scrollTriggerPromise = import("gsap/ScrollTrigger").then(mod => {
      ScrollTriggerPlugin = mod.ScrollTrigger || mod.default;
      gsap.registerPlugin(ScrollTriggerPlugin);
      return ScrollTriggerPlugin;
    });
  }
  return scrollTriggerPromise;
}

function isDarkTheme() {
  return document.documentElement.dataset.theme === "dark";
}

function getPalette() {
  return isDarkTheme() ? BAG_3D_CONFIG.colors.dark : BAG_3D_CONFIG.colors.light;
}

function isMobileViewport() {
  return window.innerWidth <= BAG_3D_CONFIG.mobile.breakpoint;
}

function getActiveView() {
  const hash = location.hash.slice(1);
  if (hash === "profile" || hash === "ready" || hash === "dashboard" || hash === "planner") {
    const section = document.getElementById(hash);
    if (section && !section.hidden) return hash;
  }
  return hash === "guide" ? "guide" : "welcome";
}

/**
 * Projects a CSS viewport point (x, y) and desired CSS pixel height at worldZ
 * into camera-aligned Three.js coordinates.
 */
function screenRectToWorld(camera, viewportW, viewportH, screenX, screenY, targetPxHeight, worldZ = 0) {
  const dist = Math.max(0.4, camera.position.z - worldZ);
  const vFovRad = THREE.MathUtils.degToRad(camera.fov);
  const visibleHeight = 2 * Math.tan(vFovRad / 2) * dist;
  const visibleWidth = visibleHeight * camera.aspect;
  const ndcX = (screenX / Math.max(1, viewportW)) * 2 - 1;
  const ndcY = -(screenY / Math.max(1, viewportH)) * 2 + 1;
  return {
    x: ndcX * (visibleWidth / 2),
    y: ndcY * (visibleHeight / 2),
    scale: (targetPxHeight / Math.max(1, viewportH)) * (visibleHeight / 1.85),
  };
}

function createSharedCanvas() {
  const existing = document.getElementById("pb-webgl-canvas");
  if (existing) existing.remove();
  const canvas = document.createElement("canvas");
  canvas.id = "pb-webgl-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.tabIndex = -1;
  document.body.append(canvas);
  return canvas;
}

function nextFrameYield() {
  return new Promise(resolve => requestAnimationFrame(() => resolve()));
}

function readProfileMetrics() {
  const form = document.querySelector("#profile form");
  if (!form) return { hasLevel: false, hasYear: false, interestCount: 0, stepsDone: 0 };
  const data = new FormData(form);
  const hasLevel = Boolean(data.get("level"));
  const hasYear = Boolean(document.getElementById("year")?.value);
  const interestCount = data.getAll("interest").length;
  const stepsDone = Number(hasLevel) + Number(hasYear) + Number(interestCount > 0);
  return { hasLevel, hasYear, interestCount, stepsDone };
}

async function initPathBridge3D() {
  if (!BAG_3D_CONFIG.enabled) return;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotionQuery.matches) return;

  const isMobile = isMobileViewport();
  const quality = { segments: 3, radialSegments: 16 };

  let renderer;
  const canvas = createSharedCanvas();

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
  } catch {
    canvas.remove();
    return;
  }

  function resizeCanvas(width, height) {
    const mobile = BAG_3D_CONFIG.mobile;
    // Sharpen phone displays while bounding the cost of the full-screen buffer.
    const maxDpr = isMobileViewport()
      ? Math.min(mobile.maxDpr, Math.sqrt(mobile.maxRenderPixels / (width * height)))
      : 2;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, maxDpr);
    renderer.setDrawingBufferSize(width, height, pixelRatio);
    // Match the camera's viewport even as mobile browser bars expand or collapse.
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  resizeCanvas(Math.max(1, window.innerWidth), Math.max(1, window.innerHeight));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    38,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    60
  );
  camera.position.set(0, 0.35, 6.2);

  let palette = getPalette();

  const hemiLight = new THREE.HemisphereLight(palette.lightKey, palette.lightFill, 1.45);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(palette.lightKey, 1.35);
  keyLight.position.set(3.5, 5.5, 4.8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(palette.lightRim, 0.65);
  rimLight.position.set(-4.0, 2.2, -3.5);
  scene.add(rimLight);

  await nextFrameYield();

  const deps = { THREE, RoundedBoxGeometry };
  const bagRig = createBackpackRig(deps, palette, quality);
  scene.add(bagRig.root);

  await nextFrameYield();

  const itemCollection = createOpportunityItems(deps, palette, quality);
  for (const item of itemCollection.items) {
    item.group.visible = false;
    scene.add(item.group);
  }

  // Lazy-created when saving an opportunity or rendering Hero/Ready floaters
  let dropItemClone = null;
  let dropItemContainer = null;
  let floatersRig = null;

  function ensureDropRig() {
    if (dropItemClone) return;
    dropItemClone = createOpportunityItems(deps, palette, { segments: 1, radialSegments: 10 });
    dropItemContainer = new THREE.Group();
    dropItemContainer.visible = false;
    for (const item of dropItemClone.items) {
      item.group.visible = false;
      dropItemContainer.add(item.group);
    }
    scene.add(dropItemContainer);
  }

  function ensureFloatersRig() {
    if (floatersRig || !BAG_3D_CONFIG.features.heroFloaters || isMobileViewport()) return;
    floatersRig = createHeroFloaters(THREE, palette, quality);
    floatersRig.root.visible = false;
    scene.add(floatersRig.root);
  }

  // Soft circular halo rendered behind the active stage backpack
  const heroHaloGeo = new THREE.CircleGeometry(1.5, isMobile ? 24 : 36);
  const heroHaloMat = new THREE.MeshBasicMaterial({
    color: palette.halo,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const heroHalo = new THREE.Mesh(heroHaloGeo, heroHaloMat);
  heroHalo.visible = false;
  scene.add(heroHalo);

  // Runtime state driven by GSAP + ScrollTrigger + UI interactions
  const state = {
    mode: "intro", // "intro" | "persistent"
    contextLost: false,
    disposed: false,
    tabHidden: document.hidden,
    inViewport: true,
    rectsDirty: true,
        activeView: getActiveView(),
    snapFrames: 0,
    heroToGuideMix: 0,
    guideProgress: 0,
    profileProgress: 0,
    profileMetrics: readProfileMetrics(),
    spotlightType: "",
    celebrateSpin: 0,
    mouseX: 0,
    mouseY: 0,
    smoothMouseX: 0,
    smoothMouseY: 0,
    passThroughBoost: 0,
    passThroughTilt: 0,
    saveDropActive: false,
    saveBounceScale: 0,
    introOpen: 0,
    introZip: 0,
    introPocket: 0,
    introOrbit: 0,
    introItemSpread: 0,
    introItemLift: 0,
    introFov: 38,
    introBaseX: 0,
    introBaseY: -0.8,
    introBaseScale: 1,
    clockTime: 0,
  };

  // Cached stage rects updated cleanly only when rectsDirty is set (prevents layout thrashing)
  const rectCache = {
    sceneStage: null,
    guideHead: null,
    guideCta: null,
    profileArt: null,
    readyArt: null,
    dashboardArt: null,
    plannerHeader: null,
  };

  function markRectsDirty() {
    state.rectsDirty = true;
  }

  function refreshRectCache() {
    rectCache.sceneStage = document.querySelector(".scene-stage")?.getBoundingClientRect() || null;
    rectCache.guideHead = document.querySelector("#guide .section-head")?.getBoundingClientRect() || null;
    rectCache.guideCta = document.querySelector("#guide .guide-cta")?.getBoundingClientRect() || null;
    rectCache.profileArt = document.querySelector(".profile-art")?.getBoundingClientRect() || null;
    rectCache.readyArt = document.querySelector(".ready-art")?.getBoundingClientRect() || null;
    rectCache.dashboardArt = document.querySelector(".dashboard-art")?.getBoundingClientRect() || null;
    rectCache.plannerHeader = document.querySelector(".planner-header")?.getBoundingClientRect() || null;
    state.rectsDirty = false;
  }

  let scrollTriggers = [];
  let introTl = null;
  let passThroughTween = null;
  let celebrateTween = null;
  let bounceTween = null;
  let dropTl = null;
  let introBackdrop = null;
  let introUi = null;
  let skipBtn = null;
  let scrollLockCompensation = "";
  let bridgeDrawPath = null;
  let bridgePathLength = 0;

  function lockScroll() {
    const gap = window.innerWidth - document.documentElement.clientWidth;
    if (gap > 0) {
      scrollLockCompensation = document.body.style.paddingRight;
      document.body.style.paddingRight = `${gap}px`;
    }
    document.documentElement.classList.add("pb-intro-locked");
  }

  function unlockScroll() {
    document.documentElement.classList.remove("pb-intro-locked");
    if (scrollLockCompensation !== undefined) {
      document.body.style.paddingRight = scrollLockCompensation;
    }
  }

  function applyTheme(nextDark) {
    palette = nextDark ? BAG_3D_CONFIG.colors.dark : BAG_3D_CONFIG.colors.light;
    hemiLight.color.set(palette.lightKey);
    hemiLight.groundColor.set(palette.lightFill);
    keyLight.color.set(palette.lightKey);
    rimLight.color.set(palette.lightRim);
    bagRig.updatePalette(palette);
    itemCollection.updatePalette(palette);
    if (dropItemClone) dropItemClone.updatePalette(palette);
    if (floatersRig) floatersRig.updatePalette(palette);
    heroHaloMat.color.set(palette.halo);
  }

  const themeObserver = new MutationObserver(() => {
    applyTheme(isDarkTheme());
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  function setupBridgeMotif() {
    if (!BAG_3D_CONFIG.features.bridgeMotif) return;
    const guide = document.getElementById("guide");
    const steps = guide?.querySelector(".steps");
    if (!guide || !steps || guide.querySelector(".pb-bridge-svg")) return;

    const wrap = document.createElement("div");
    wrap.className = "pb-bridge-wrap";
    steps.parentNode.insertBefore(wrap, steps);
    wrap.append(steps);

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "pb-bridge-svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("viewBox", "0 0 1000 100");
    svg.setAttribute("preserveAspectRatio", "none");

    const d = "M 60 66 Q 280 8 500 54 T 940 66";
    const track = document.createElementNS(svgNS, "path");
    track.setAttribute("class", "pb-bridge-track");
    track.setAttribute("d", d);

    const draw = document.createElementNS(svgNS, "path");
    draw.setAttribute("class", "pb-bridge-draw");
    draw.setAttribute("d", d);

    const pierCoords = [[60, 66], [500, 54], [940, 66]];
    svg.append(track, draw);
    for (const [cx, cy] of pierCoords) {
      const c = document.createElementNS(svgNS, "circle");
      c.setAttribute("class", "pb-bridge-pier");
      c.setAttribute("cx", String(cx));
      c.setAttribute("cy", String(cy));
      c.setAttribute("r", "5.5");
      svg.append(c);
    }

    wrap.insertBefore(svg, steps);
    bridgeDrawPath = draw;
    bridgePathLength = 1040;
    draw.style.strokeDasharray = `${bridgePathLength}`;
    draw.style.strokeDashoffset = `${bridgePathLength}`;
  }

  let activeTiltCard = null;
  function clearCardTilt(card) {
    if (!card) return;
    card.classList.remove("is-tilting");
    card.style.removeProperty("--pb-rx");
    card.style.removeProperty("--pb-ry");
    card.style.removeProperty("--pb-ty");
    if (activeTiltCard === card) activeTiltCard = null;
  }

  function handleCardPointerMove(event) {
    if (!BAG_3D_CONFIG.features.cardTilt || reducedMotionQuery.matches) return;
    const card = event.target.closest?.("#guide .steps li, #cards article");
    if (!card) {
      if (activeTiltCard) clearCardTilt(activeTiltCard);
      return;
    }
    if (activeTiltCard && activeTiltCard !== card) clearCardTilt(activeTiltCard);
    activeTiltCard = card;

    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    const maxDeg = BAG_3D_CONFIG.parallax.cardTiltMaxDeg;
    card.classList.add("is-tilting");
    card.style.setProperty("--pb-rx", `${(-ny * maxDeg * 2).toFixed(2)}deg`);
    card.style.setProperty("--pb-ry", `${(nx * maxDeg * 2).toFixed(2)}deg`);
    card.style.setProperty("--pb-ty", "-4px");
  }

  function handleDocumentPointerLeave() {
    if (activeTiltCard) clearCardTilt(activeTiltCard);
  }

  function handleDocumentPointerOut(event) {
    const card = event.target.closest?.("#guide .steps li, #cards article");
    if (card && !card.contains(event.relatedTarget)) {
      clearCardTilt(card);
    }
  }

  const supportsHoverPointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function setupCardTilt() {
    if (!BAG_3D_CONFIG.features.cardTilt) return;
    document.documentElement.classList.add("pb-tilt-enabled");
    if (supportsHoverPointer) {
      document.addEventListener("pointermove", handleCardPointerMove, { passive: true });
      document.addEventListener("pointerleave", handleDocumentPointerLeave, { passive: true });
      document.addEventListener("pointerout", handleDocumentPointerOut, { passive: true });
    }
  }

  function triggerBagBounce(strength = 1) {
    if (reducedMotionQuery.matches || state.mode !== "persistent") return;
    if (bounceTween) bounceTween.kill();
    bounceTween = gsap.timeline()
      .to(state, { saveBounceScale: strength, duration: 0.14, ease: "power2.out" })
      .to(state, { saveBounceScale: 0, duration: 0.34, ease: "elastic.out(1.2, 0.45)" });
  }

  function triggerReadyCelebration() {
    if (!BAG_3D_CONFIG.features.readyCelebration || reducedMotionQuery.matches) return;
    if (celebrateTween) celebrateTween.kill();
    state.celebrateSpin = 0;
    celebrateTween = gsap.to(state, {
      celebrateSpin: Math.PI * 2,
      duration: 0.95,
      ease: "power2.out",
    });
    triggerBagBounce(1.1);
  }

  function triggerSectionPassThrough() {
    if (!BAG_3D_CONFIG.features.sectionTransitions || reducedMotionQuery.matches) return;
    if (state.mode !== "persistent") return;
    if (passThroughTween) passThroughTween.kill();

    const dur = Math.min(0.66, (BAG_3D_CONFIG.transition.durationMs || 520) / 1000);
    const half = dur * 0.45;
    state.passThroughBoost = 0;
    state.passThroughTilt = 0;

    passThroughTween = gsap.timeline()
      .to(state, {
        passThroughBoost: 1,
        passThroughTilt: 0.48,
        duration: half,
        ease: "power2.in",
      })
      .to(state, {
        passThroughBoost: 0,
        passThroughTilt: 0,
        duration: dur - half,
        ease: "power2.out",
      });
  }

  function getDashboardCornerCoords(vw, vh) {
    const mobile = isMobileViewport();
    const dashGutter = (vw - Math.min(1160, vw - 32)) * 0.5;
    const x = dashGutter >= 76 ? vw - dashGutter * 0.5 : (mobile ? vw - 44 : vw - 56);
    const y = mobile ? vh - 46 : vh - 62;
    return { x, y, dashGutter };
  }

  function triggerSaveDrop(itemType, originRect) {
    if (!BAG_3D_CONFIG.features.saveDrop || reducedMotionQuery.matches) return;
    if (state.mode !== "persistent") return;

    ensureDropRig();
    const matchEntry = dropItemClone.items.find(i => i.key === itemType) || dropItemClone.items[0];
    for (const item of dropItemClone.items) {
      item.group.visible = item === matchEntry;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const startX = originRect ? originRect.left + originRect.width * 0.5 : vw * 0.5;
    const startY = originRect ? originRect.top + originRect.height * 0.5 : vh * 0.45;

    // Fly into .dashboard-art when visible at top, otherwise into the corner saved bag
    const dashArt = rectCache.dashboardArt;
    const useDashArt = state.activeView === "dashboard" && dashArt && dashArt.width > 40 && dashArt.bottom > 86;
    const corner = getDashboardCornerCoords(vw, vh);
    const endX = useDashArt ? dashArt.left + dashArt.width * 0.5 : corner.x;
    const endY = useDashArt ? dashArt.top + dashArt.height * 0.5 : corner.y;

    if (dropTl) dropTl.kill();
    const proxy = { t: 0, scale: 0.38 };
    dropItemContainer.visible = true;
    state.saveDropActive = true;
    canvas.classList.add("is-drop-top");

    dropTl = gsap.timeline({
      onUpdate: () => {
        const t = proxy.t;
        const arc = Math.sin(t * Math.PI) * 120;
        const curScreenX = THREE.MathUtils.lerp(startX, endX, t);
        const curScreenY = THREE.MathUtils.lerp(startY, endY, t) - arc;
        const worldPos = screenRectToWorld(camera, vw, vh, curScreenX, curScreenY, 54, 1.4);
        dropItemContainer.position.set(worldPos.x, worldPos.y, 1.4);
        dropItemContainer.scale.setScalar(worldPos.scale * 1.15 * proxy.scale);
        dropItemContainer.rotation.set(t * 2.2, t * 5.2, Math.sin(t * Math.PI) * 0.5);
      },
      onComplete: () => {
        dropItemContainer.visible = false;
        state.saveDropActive = false;
        canvas.classList.remove("is-drop-top");
      },
    });

    dropTl.to(proxy, { t: 0.42, scale: 1.0, duration: 0.22, ease: "power2.out" })
      .to(proxy, { t: 1.0, scale: 0.28, duration: 0.32, ease: "power2.in" })
      .to(state, { saveBounceScale: 1, duration: 0.14, ease: "power2.out" }, "-=0.05")
      .to(state, { saveBounceScale: 0, duration: 0.28, ease: "elastic.out(1.2, 0.45)" });
  }

  // Named DOM listeners cleanly removed inside disposeAll()
  function handleDocumentClick(event) {
    const saveBtn = event.target.closest?.("[data-save-id]");
    if (saveBtn) {
      const wasPressed = saveBtn.getAttribute("aria-pressed") === "true";
      const card = saveBtn.closest("[data-type], .card-inner");
      const type = card?.dataset?.type || "Scholarship";
      const rect = saveBtn.getBoundingClientRect();

      queueMicrotask(() => {
        if (!wasPressed && saveBtn.getAttribute("aria-pressed") === "true") {
          triggerSaveDrop(type, rect);
        }
      });
      return;
    }

    const chipBtn = event.target.closest?.("[data-chip-type]");
    if (chipBtn) {
      state.spotlightType = chipBtn.dataset.chipType || "";
      triggerBagBounce(0.65);
    }
  }

  function handleFormAndFilterChange(event) {
    const target = event.target;
    if (target.closest?.("#profile form")) {
      state.profileMetrics = readProfileMetrics();
      markRectsDirty();
      if (BAG_3D_CONFIG.features.profileReactions) {
        triggerBagBounce(0.8);
      }
      return;
    }

    if (target.id === "type-filter") {
      state.spotlightType = target.value || "";
      triggerBagBounce(0.65);
      return;
    }

    if (target.closest?.(".plan-step input[type='checkbox']")) {
      triggerBagBounce(0.85);
    }
  }

  function handleOpportunityHover(event) {
    if (!BAG_3D_CONFIG.features.dashboardSpotlight) return;
    const card = event.target.closest?.("#cards article[data-type], #saved-list article[data-type]");
    if (card) {
      state.spotlightType = card.dataset.type || "";
    }
  }

  document.addEventListener("click", handleDocumentClick, { passive: true });
  document.addEventListener("change", handleFormAndFilterChange, { passive: true });
  document.addEventListener("pointerover", handleOpportunityHover, { passive: true });
  document.addEventListener("focusin", handleOpportunityHover, { passive: true });

  let rebuildInFlight = 0;
  async function rebuildScrollTriggers() {
    for (const st of scrollTriggers) st.kill();
    scrollTriggers = [];
    state.activeView = getActiveView();

    if (!BAG_3D_CONFIG.features.scrollBag) return;

    const gen = ++rebuildInFlight;
    const ScrollTrigger = await ensureScrollTrigger().catch(() => null);
    if (!ScrollTrigger || state.disposed || gen !== rebuildInFlight) return;

    const welcomeEl = document.getElementById("welcome");
    const guideEl = document.getElementById("guide");
    const profileEl = document.getElementById("profile");

    if (welcomeEl && !welcomeEl.hidden && guideEl) {
      let enteredGuide = false;
      const scopeEl = welcomeEl.querySelector(".scope-strip");
      const stTransition = ScrollTrigger.create({
        trigger: scopeEl || guideEl,
        start: "top 82%",
        endTrigger: guideEl,
        end: "top 42%",
        scrub: 0.35,
        onUpdate: self => {
          state.heroToGuideMix = self.progress;
        },
      });
      const stGuide = ScrollTrigger.create({
        trigger: guideEl,
        start: "top 75%",
        end: "bottom 72%",
        scrub: 0.35,
        onUpdate: self => {
          state.guideProgress = self.progress;
          if (bridgeDrawPath && bridgePathLength) {
            const offset = bridgePathLength * (1 - self.progress);
            bridgeDrawPath.style.strokeDashoffset = `${offset.toFixed(1)}`;
          }
          if (self.progress > 0.08 && !enteredGuide) {
            enteredGuide = true;
            if (state.activeView === "welcome") {
              state.activeView = "guide";
              triggerSectionPassThrough();
            }
          } else if (self.progress <= 0.04 && enteredGuide) {
            enteredGuide = false;
            if (location.hash.slice(1) !== "guide") {
              state.activeView = "welcome";
            }
          }
        },
      });
      scrollTriggers.push(stTransition, stGuide);
    }

    if (profileEl && !profileEl.hidden) {
      const stProfile = ScrollTrigger.create({
        trigger: profileEl,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.35,
        onUpdate: self => {
          state.profileProgress = self.progress;
        },
      });
      scrollTriggers.push(stProfile);
    }

    ScrollTrigger.refresh();
  }

  function finishIntroToPersistent(immediate = false) {
    if (state.mode === "persistent") return;
    if (introTl) {
      introTl.kill();
      introTl = null;
    }

    try {
      sessionStorage.setItem(BAG_3D_CONFIG.intro.storageKey, "1");
    } catch {}

    unlockScroll();

    const skipWasFocused = skipBtn && document.activeElement === skipBtn;
    if (introUi) {
      introUi.remove();
      introUi = null;
      skipBtn = null;
    }

    document.documentElement.classList.add("pb-3d-ready");
    canvas.classList.remove("is-intro");
    canvas.classList.add("is-active");
    state.mode = "persistent";
    ensureFloatersRig();

    camera.fov = 38;
    camera.position.set(0, 0.35, 6.2);
    camera.updateProjectionMatrix();
    state.passThroughBoost = 0;
    state.passThroughTilt = 0;
    state.snapFrames = 2;
    markRectsDirty();

    if (immediate) {
      refreshRectCache();
      updatePersistentFrame(1);
      canvas.style.opacity = "";
      if (introBackdrop) {
        introBackdrop.remove();
        introBackdrop = null;
      }
    } else {
      canvas.style.opacity = "0";
      gsap.to(canvas, {
        opacity: 1,
        duration: 0.28,
        ease: "power2.out",
        onComplete: () => { canvas.style.opacity = ""; },
      });
      if (introBackdrop) {
        const el = introBackdrop;
        introBackdrop = null;
        gsap.to(el, {
          opacity: 0,
          duration: 0.26,
          ease: "power2.out",
          onComplete: () => el.remove(),
        });
      }
    }

    if (skipWasFocused) {
      document.querySelector("h1")?.focus({ preventScroll: true });
    }

    // Defer ScrollTrigger chunk hydration slightly after transition so main thread stays below 50ms tasks
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(() => rebuildScrollTriggers(), { timeout: 300 });
    } else {
      setTimeout(() => rebuildScrollTriggers(), 60);
    }
  }

  // Feature 1: Snappier intro animation (~2.2s desktop, ~1.7s mobile, skippable)
  function playIntro() {
    const mobile = isMobileViewport();
    const duration = mobile ? BAG_3D_CONFIG.mobile.introDuration : BAG_3D_CONFIG.intro.duration;
    const tScale = duration / 3.5;

    try {
      sessionStorage.setItem(BAG_3D_CONFIG.intro.storageKey, "1");
    } catch {}

    lockScroll();

    introBackdrop = document.createElement("div");
    introBackdrop.id = "pb-intro-backdrop";
    introBackdrop.setAttribute("aria-hidden", "true");
    document.body.append(introBackdrop);

    introUi = document.createElement("div");
    introUi.id = "pb-intro-ui";

    const badge = document.createElement("span");
    badge.className = "pb-intro-chip";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = "PathBridge 3D";

    skipBtn = document.createElement("button");
    skipBtn.type = "button";
    skipBtn.id = "pb-skip-intro";
    skipBtn.textContent = BAG_3D_CONFIG.intro.skipLabel;
    skipBtn.setAttribute("aria-label", "Skip 3D backpack intro and go to PathBridge");
    skipBtn.addEventListener("click", () => finishIntroToPersistent(true));

    introUi.append(badge, skipBtn);
    document.body.prepend(introUi);

    canvas.classList.add("is-intro", "is-active");
    state.mode = "intro";

    const allowedKeys = new Set(mobile ? BAG_3D_CONFIG.mobile.items : BAG_3D_CONFIG.intro.items);
    for (const item of itemCollection.items) {
      item.group.visible = allowedKeys.has(item.key);
    }

    state.introOpen = 0;
    state.introZip = 0;
    state.introPocket = 0;
    state.introItemLift = 0;
    state.introItemSpread = 0;
    state.introOrbit = 0;
    state.introFov = 38;
    camera.fov = 38;
    camera.position.set(0, 0.45, 5.4);
    camera.updateProjectionMatrix();

    const targetH = mobile ? Math.min(window.innerWidth * 0.56, 220) : Math.min(window.innerHeight * 0.44, 310);
    const introRef = screenRectToWorld(camera, window.innerWidth, Math.max(1, window.innerHeight), window.innerWidth * 0.5, window.innerHeight * 0.54, targetH, 0);
    state.introBaseX = introRef.x;
    state.introBaseY = introRef.y - introRef.scale * 0.86;
    state.introBaseScale = introRef.scale;
    const mouthY = state.introBaseY + introRef.scale * 1.08;

    const stageRect = document.querySelector(".scene-stage")?.getBoundingClientRect();
    const clipX = stageRect ? `${Math.round(stageRect.left + stageRect.width * 0.5)}px` : "72%";
    const clipY = stageRect ? `${Math.round(stageRect.top + stageRect.height * 0.48)}px` : "48%";
    const maxClipRadius = Math.ceil(Math.hypot(window.innerWidth, window.innerHeight)) + 64;
    introBackdrop.style.clipPath = `circle(${maxClipRadius}px at ${clipX} ${clipY})`;

    introTl = gsap.timeline({
      onComplete: () => finishIntroToPersistent(false),
    });

    introTl
      .to(state, { introZip: 1, duration: 0.68 * tScale, ease: "power2.inOut" }, 0.16 * tScale)
      .to(state, { introPocket: 0.9, duration: 0.68 * tScale, ease: "power2.out" }, 0.34 * tScale)
      .to(state, { introOpen: 1, duration: 0.64 * tScale, ease: "back.out(1.25)" }, 0.52 * tScale)
      .to(state, { introItemLift: 1, duration: 0.78 * tScale, ease: "power2.out" }, 0.88 * tScale)
      .to(state, { introItemSpread: 1, duration: 0.78 * tScale, ease: "power2.out" }, 0.9 * tScale)
      .to(state, { introOrbit: Math.PI * 0.62, duration: 1.45 * tScale, ease: "power1.inOut" }, 1.05 * tScale)
      .to(camera.position, { x: state.introBaseX, y: mouthY, z: 0.75, duration: 0.78 * tScale, ease: "power2.in" }, 2.4 * tScale)
      .to(state, { introFov: 54, duration: 0.78 * tScale, ease: "power2.in" }, 2.4 * tScale)
      .to(canvas, { opacity: 0, duration: 0.38 * tScale, ease: "power2.in" }, 2.95 * tScale)
      .to(introBackdrop, {
        clipPath: `circle(0px at ${clipX} ${clipY})`,
        opacity: 0,
        duration: 0.52 * tScale,
        ease: "power2.inOut",
      }, 2.95 * tScale);
  }

  function handleKeyDown(event) {
    if (event.key === "Escape" && state.mode === "intro") {
      finishIntroToPersistent(true);
    }
  }
  document.addEventListener("keydown", handleKeyDown);

  function handlePointerMove(event) {
    if (isMobileViewport()) return;
    state.mouseX = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    state.mouseY = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
  }
  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  window.addEventListener("scroll", markRectsDirty, { passive: true });

  let prevView = getActiveView();
  function syncViewAfterHashChange() {
    const nextView = getActiveView();
    refreshRectCache();
    state.snapFrames = 2;
    state.spotlightType = "";
    if (nextView === "profile") {
      state.profileMetrics = readProfileMetrics();
    }
    if (nextView !== prevView) {
      const targetEl = document.getElementById(nextView === "guide" ? "welcome" : nextView);
      if (targetEl && nextView !== "welcome" && nextView !== "guide") {
        targetEl.classList.remove("pb-section-enter");
        void targetEl.offsetWidth;
        targetEl.classList.add("pb-section-enter");
      }
      prevView = nextView;
      state.activeView = nextView;
      if (state.mode === "persistent") {
        if (nextView === "ready") triggerReadyCelebration();
        else triggerSectionPassThrough();
      }
    }
    if (state.mode === "persistent" && !state.contextLost) {
      updatePersistentFrame(0.016);
      renderer.render(scene, camera);
    }
    rebuildScrollTriggers();
  }

  function handleHashChange() {
    // app.js toggles [hidden] synchronously before this listener; sync immediately and double-check next frame
    syncViewAfterHashChange();
    requestAnimationFrame(() => {
      markRectsDirty();
      refreshRectCache();
      state.snapFrames = 1;
    });
  }
  window.addEventListener("hashchange", handleHashChange);

  function handleResize() {
    if (state.disposed || state.contextLost) return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    resizeCanvas(w, h);
    markRectsDirty();
    refreshRectCache();
    state.snapFrames = 2;
    ScrollTriggerPlugin?.refresh();
  }
  window.addEventListener("resize", handleResize, { passive: true });

  function handleVisibilityChange() {
    state.tabHidden = document.hidden;
    if (!state.tabHidden && !state.disposed) {
      lastTick = performance.now();
    }
  }
  document.addEventListener("visibilitychange", handleVisibilityChange);

  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === canvas) {
        state.inViewport = entry.isIntersecting;
      }
    }
  });
  io.observe(canvas);

  function handleContextLost(event) {
    event.preventDefault();
    state.contextLost = true;
    unlockScroll();
    document.documentElement.classList.remove("pb-3d-ready");
    if (introBackdrop) introBackdrop.remove();
    if (introUi) introUi.remove();
    canvas.classList.remove("is-active", "is-intro", "is-drop-top");
  }

  function handleContextRestored() {
    state.contextLost = false;
    if (state.mode === "persistent") {
      document.documentElement.classList.add("pb-3d-ready");
      canvas.classList.add("is-active");
      markRectsDirty();
    }
  }

  canvas.addEventListener("webglcontextlost", handleContextLost);
  canvas.addEventListener("webglcontextrestored", handleContextRestored);

  function updatePersistentFrame(dt) {
    if (state.rectsDirty) refreshRectCache();

    const vw = window.innerWidth;
    const vh = Math.max(1, window.innerHeight);
    const mobile = isMobileViewport();

    const passKick = state.passThroughBoost;
    camera.fov = THREE.MathUtils.lerp(camera.fov, 38 + passKick * 9, Math.min(1, dt * 10));
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, state.smoothMouseX * 0.12, Math.min(1, dt * 6));
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, -state.smoothMouseY * 0.08, Math.min(1, dt * 6));
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, 6.2 - passKick * 1.4, Math.min(1, dt * 10));
    camera.updateProjectionMatrix();

    let targetScreenX = vw * 0.72;
    let targetScreenY = vh * 0.5;
    let targetHeightPx = mobile ? 140 : 210;
    let targetOpen = 0.04;
    let targetZip = 0.06;
    let targetPocket = 0.02;
    let targetRotY = -0.22 + state.smoothMouseX * BAG_3D_CONFIG.parallax.heroStrength;
    let targetRotX = 0.06 + state.smoothMouseY * (BAG_3D_CONFIG.parallax.bagTiltStrength * 0.6);

    let bagVisible = true;
    let itemMode = "none"; // "guide" | "profile" | "ready" | "dashboard" | "none"
    let haloOpacity = 0;
    let showFloatersMode = "none"; // "hero" | "ready" | "none"
    let stageRefWidth = 180;

    const view = state.activeView;
    const gProg = state.guideProgress;

    if (view === "welcome" || view === "guide") {
      const stageRect = rectCache.sceneStage;
      const heroX = stageRect && stageRect.width > 40 ? stageRect.left + stageRect.width * 0.5 : vw * 0.72;
      const heroY = stageRect && stageRect.height > 40 ? stageRect.top + stageRect.height * 0.54 : vh * 0.46;
      const heroPx = stageRect && stageRect.height > 40 ? stageRect.height * 0.68 : 220;

      const guideHeadRect = rectCache.guideHead;
      const guideCtaRect = rectCache.guideCta;
      const openRightGutter = (vw - Math.min(1200, vw - 32)) * 0.5;
      let guideCornerX = openRightGutter >= 90 ? vw - openRightGutter * 0.5 : (guideCtaRect ? guideCtaRect.left - 85 : vw * 0.72);
      let guideCornerY = openRightGutter >= 90
        ? vh * 0.62
        : Math.max(130, (guideHeadRect ? guideHeadRect.top + guideHeadRect.height * 0.48 : vh * 0.36));
      if (mobile) {
        guideCornerX = vw - 52;
        guideCornerY = vh - 64;
      }
      const guidePx = mobile ? 74 : (openRightGutter >= 90 ? 128 : 94);

      const mix = view === "guide" ? Math.max(state.heroToGuideMix, THREE.MathUtils.smoothstep(gProg, 0.0, 0.2)) : state.heroToGuideMix;
      targetScreenX = THREE.MathUtils.lerp(heroX, guideCornerX, mix);
      targetScreenY = THREE.MathUtils.lerp(heroY, guideCornerY, mix);
      targetHeightPx = THREE.MathUtils.lerp(heroPx, guidePx, mix);

      targetOpen = THREE.MathUtils.lerp(0.03, 0.58, gProg);
      targetZip = THREE.MathUtils.lerp(0.04, 0.94, THREE.MathUtils.clamp(gProg * 2.2, 0, 1));
      targetPocket = THREE.MathUtils.lerp(0.02, 0.48, gProg);
      targetRotY = THREE.MathUtils.lerp(-0.22, -0.34, mix) + state.smoothMouseX * BAG_3D_CONFIG.parallax.heroStrength;

      if (gProg > 0.08) itemMode = "guide";
      haloOpacity = mix < 0.75 ? 0.72 * (1 - mix * 1.3) : 0;
      if (mix < 0.75 && !mobile) showFloatersMode = "hero";
    } else if (view === "profile") {
      const pArt = rectCache.profileArt;
      const inStage = pArt && pArt.width > 40 && pArt.bottom > 60 && pArt.top < vh - 12;
      if (inStage) {
        targetScreenX = pArt.left + pArt.width * 0.5;
        targetScreenY = pArt.top + pArt.height * 0.52;
        targetHeightPx = Math.min(pArt.height * 0.42, pArt.width * 0.34, mobile ? 76 : 104);
        stageRefWidth = pArt.width;
      } else {
        bagVisible = false;
      }
      const pm = state.profileMetrics;
      const fillRatio = pm.stepsDone / 3;
      targetOpen = 0.35 + fillRatio * 0.58;
      targetZip = 0.65 + fillRatio * 0.35;
      targetPocket = 0.25 + (pm.hasYear ? 0.45 : 0);
      targetRotY = -0.26 + Math.sin(state.clockTime * 0.9) * 0.12 + state.profileProgress * 0.35 + state.smoothMouseX * 0.18;
      itemMode = inStage ? "profile" : "none";
      haloOpacity = inStage ? 0.56 : 0;
    } else if (view === "ready") {
      const rArt = rectCache.readyArt;
      const inStage = rArt && rArt.width > 40 && rArt.bottom > 60 && rArt.top < vh - 12;
      if (inStage) {
        targetScreenX = rArt.left + rArt.width * 0.5;
        targetScreenY = rArt.top + rArt.height * 0.55;
        targetHeightPx = Math.min(rArt.height * 0.44, rArt.width * 0.36, mobile ? 92 : 134);
        stageRefWidth = rArt.width;
      } else {
        bagVisible = false;
      }
      targetOpen = 0.92;
      targetZip = 1.0;
      targetPocket = 0.68;
      targetRotY = -0.22 + state.celebrateSpin + Math.sin(state.clockTime * 1.1) * 0.16 + state.smoothMouseX * 0.2;
      itemMode = inStage ? "ready" : "none";
      haloOpacity = inStage ? 0.64 : 0;
      if (inStage && !mobile) showFloatersMode = "ready";
    } else if (view === "dashboard") {
      const dArt = rectCache.dashboardArt;
      const inHeroStage = dArt && dArt.width > 40 && dArt.bottom > 70 && dArt.top < vh - 12;
      if (inHeroStage) {
        targetScreenX = dArt.left + dArt.width * 0.5;
        targetScreenY = dArt.top + dArt.height * 0.53;
        targetHeightPx = Math.min(dArt.height * 0.38, dArt.width * 0.34, mobile ? 68 : 78);
        stageRefWidth = dArt.width;
        targetOpen = 0.72 + (state.saveDropActive ? 0.24 : 0);
        targetZip = 0.96;
        targetPocket = 0.35;
        targetRotY = -0.24 + Math.sin(state.clockTime * 1.0) * 0.14 + state.smoothMouseX * 0.18;
        itemMode = "dashboard";
        haloOpacity = 0.52;
      } else {
        const corner = getDashboardCornerCoords(vw, vh);
        targetScreenX = corner.x;
        targetScreenY = corner.y;
        targetHeightPx = mobile ? 56 : (corner.dashGutter >= 76 ? 88 : 68);
        targetOpen = 0.58 + (state.saveDropActive ? 0.36 : 0);
        targetZip = 0.94;
        targetPocket = 0.24;
        targetRotY = -0.34 + state.smoothMouseX * 0.1;
      }
    } else {
      // planner (Saved opportunities) -> place in open top-right beside .planner-header or side gutter so Deadlines panel is never touched
      const corner = getDashboardCornerCoords(vw, vh);
      const pHead = rectCache.plannerHeader;
      if (corner.dashGutter < 76 && pHead && pHead.bottom > 80 && !mobile) {
        targetScreenX = vw - 90;
        targetScreenY = Math.max(128, pHead.top + pHead.height * 0.55);
        targetHeightPx = 86;
      } else {
        targetScreenX = corner.x;
        targetScreenY = corner.y;
        targetHeightPx = mobile ? 56 : (corner.dashGutter >= 76 ? 88 : 68);
      }
      targetOpen = 0.62 + (state.saveDropActive ? 0.32 : 0);
      targetZip = 0.94;
      targetPocket = 0.28;
      targetRotY = -0.34 + state.smoothMouseX * 0.12;
    }

    targetOpen = THREE.MathUtils.clamp(targetOpen + passKick * 0.55, 0, 1);
    targetRotX += state.passThroughTilt * 0.45;
    targetHeightPx *= 1 + passKick * (itemMode === "none" ? 0.5 : 0.16);

    bagRig.root.visible = bagVisible;

    const worldTarget = screenRectToWorld(camera, vw, vh, targetScreenX, targetScreenY, targetHeightPx, 0);
    const snapNow = state.snapFrames > 0;
    if (snapNow) state.snapFrames -= 1;
    const lerpRate = snapNow ? 1 : Math.min(1, dt * 8);
    const idleFloatY = Math.sin(state.clockTime * 1.9) * 0.04;

    bagRig.root.position.x = THREE.MathUtils.lerp(bagRig.root.position.x, worldTarget.x, lerpRate);
    bagRig.root.position.y = THREE.MathUtils.lerp(bagRig.root.position.y, worldTarget.y - worldTarget.scale * 0.88 + idleFloatY, lerpRate);
    bagRig.root.position.z = THREE.MathUtils.lerp(bagRig.root.position.z, passKick * 0.95, lerpRate);

    const bounceS = state.saveBounceScale;
    const sx = worldTarget.scale * (1 + bounceS * 0.15);
    const sy = worldTarget.scale * (1 - bounceS * 0.12);
    const scaleLerpRate = snapNow ? 1 : Math.min(1, dt * 14);
    bagRig.root.scale.x = THREE.MathUtils.lerp(bagRig.root.scale.x, sx, scaleLerpRate);
    bagRig.root.scale.y = THREE.MathUtils.lerp(bagRig.root.scale.y, sy, scaleLerpRate);
    bagRig.root.scale.z = THREE.MathUtils.lerp(bagRig.root.scale.z, sx, scaleLerpRate);

    bagRig.root.rotation.y = THREE.MathUtils.lerp(bagRig.root.rotation.y, targetRotY, lerpRate);
    bagRig.root.rotation.x = THREE.MathUtils.lerp(bagRig.root.rotation.x, targetRotX, lerpRate);
    bagRig.shadowMesh.scale.setScalar(1 - idleFloatY * 0.8);
    bagRig.shadowMesh.material.opacity = 0.62;

    bagRig.setOpenState({ open: targetOpen, zip: targetZip, pocket: targetPocket });

    // Opportunity items per stage
    const itemCount = itemCollection.items.length;
    for (let i = 0; i < itemCount; i++) {
      const entry = itemCollection.items[i];

      if (itemMode === "guide") {
        const threshold = i === 0 ? 0.08 : i === 1 ? 0.36 : i === 2 ? 0.65 : 0.78;
        const pop = THREE.MathUtils.smoothstep(gProg, threshold, threshold + 0.2);
        entry.group.visible = pop > 0.02;
        if (entry.group.visible) {
          const angle = -0.75 + i * 0.55;
          const radius = worldTarget.scale * (1.25 + (i % 2) * 0.25);
          entry.group.position.set(
            bagRig.root.position.x + Math.sin(angle) * radius * pop - worldTarget.scale * 0.3,
            bagRig.root.position.y + worldTarget.scale * (1.25 + pop * (0.95 + (i % 2) * 0.35)) + Math.sin(state.clockTime * 2.2 + i) * 0.04,
            0.35 + i * 0.08
          );
          entry.group.scale.setScalar(worldTarget.scale * 0.55 * pop);
          entry.group.rotation.y = state.clockTime * 0.7 + i * 1.1;
          entry.group.rotation.x = Math.sin(state.clockTime + i) * 0.15;
        }
      } else if (itemMode === "profile") {
        const pm = state.profileMetrics;
        const activeBySlot = [
          pm.interestCount >= 1, // Scholarship Scroll
          pm.hasLevel,           // Internship Badge
          pm.interestCount >= 2, // Competition Trophy
          pm.hasYear,            // Learning Book
        ];
        entry.group.visible = activeBySlot[i];
        if (entry.group.visible) {
          const angle = (i / itemCount) * Math.PI * 2 + state.clockTime * 0.7 + state.profileProgress * 1.8;
          const orbitR = worldTarget.scale * Math.min(1.55, (stageRefWidth / Math.max(80, targetHeightPx)) * 0.68);
          entry.group.position.set(
            bagRig.root.position.x + Math.cos(angle) * orbitR,
            bagRig.root.position.y + worldTarget.scale * (1.82 + Math.sin(state.clockTime * 2 + i) * 0.12),
            Math.sin(angle) * orbitR * 0.4 + 0.22
          );
          entry.group.scale.setScalar(worldTarget.scale * 0.56);
          entry.group.rotation.y = state.clockTime * 1.1 + i * 1.2;
          entry.group.rotation.z = Math.sin(state.clockTime * 1.5 + i) * 0.16;
        }
      } else if (itemMode === "ready") {
        entry.group.visible = true;
        const angle = (i / itemCount) * Math.PI * 2 + state.clockTime * 0.85 + state.celebrateSpin;
        const orbitR = worldTarget.scale * Math.min(1.65, (stageRefWidth / Math.max(100, targetHeightPx)) * 0.62);
        entry.group.position.set(
          bagRig.root.position.x + Math.cos(angle) * orbitR,
          bagRig.root.position.y + worldTarget.scale * (1.92 + Math.sin(angle * 2) * 0.16),
          Math.sin(angle) * orbitR * 0.45 + 0.25
        );
        entry.group.scale.setScalar(worldTarget.scale * 0.64);
        entry.group.rotation.y = state.clockTime * 1.25 + i * 1.4;
        entry.group.rotation.x = Math.sin(state.clockTime * 1.6 + i) * 0.18;
      } else if (itemMode === "dashboard") {
        entry.group.visible = true;
        const isSpotlight = state.spotlightType && entry.key === state.spotlightType;
        const angle = (i / itemCount) * Math.PI * 2 + state.clockTime * 0.65;
        const orbitR = worldTarget.scale * (isSpotlight ? 0.55 : 1.42);
        const lift = isSpotlight ? 2.15 : 1.75;
        entry.group.position.set(
          bagRig.root.position.x + Math.cos(angle) * orbitR,
          bagRig.root.position.y + worldTarget.scale * lift + Math.sin(state.clockTime * 2.2 + i) * 0.05,
          isSpotlight ? 0.72 : Math.sin(angle) * 0.35 + 0.15
        );
        entry.group.scale.setScalar(worldTarget.scale * (isSpotlight ? 0.82 : 0.48));
        entry.group.rotation.y = state.clockTime * (isSpotlight ? 2.1 : 0.9) + i * 1.1;
        entry.group.rotation.x = Math.sin(state.clockTime * 1.4 + i) * 0.15;
      } else {
        entry.group.visible = false;
      }
    }

    // Soft behind-bag stage halo
    heroHalo.visible = haloOpacity > 0.02;
    if (heroHalo.visible) {
      heroHalo.position.set(bagRig.root.position.x, bagRig.root.position.y + worldTarget.scale * 0.82, -0.75);
      heroHalo.scale.setScalar(worldTarget.scale * 0.88);
      heroHaloMat.opacity = haloOpacity;
    }

    // Hero / Ready low-poly orbital satellites positioned cleanly around stage perimeter (never behind body copy)
    if (floatersRig) {
      floatersRig.root.visible = showFloatersMode !== "none";
      if (floatersRig.root.visible) {
        const px = state.smoothMouseX * BAG_3D_CONFIG.parallax.floaterStrength;
        const py = state.smoothMouseY * BAG_3D_CONFIG.parallax.floaterStrength;
        const centerX = bagRig.root.position.x;
        const centerY = bagRig.root.position.y + worldTarget.scale * 0.85;
        const ringR = worldTarget.scale * (showFloatersMode === "ready" ? 1.52 : 1.78);
        for (let i = 0; i < floatersRig.entries.length; i++) {
          const f = floatersRig.entries[i];
          const a = (i / floatersRig.entries.length) * Math.PI * 2 + state.clockTime * 0.25 + 0.45;
          f.mesh.position.set(
            centerX + Math.cos(a) * ringR + px * (0.4 + i * 0.08),
            centerY + Math.sin(a) * ringR * 0.72 - py * (0.4 + i * 0.08),
            -0.95
          );
          f.mesh.scale.setScalar(worldTarget.scale * 0.56);
          f.mesh.rotation.x += dt * 0.35;
          f.mesh.rotation.y += dt * 0.45;
        }
      }
    }
  }

  function updateIntroFrame(dt) {
    camera.fov = state.introFov;
    camera.updateProjectionMatrix();

    const baseScale = state.introBaseScale || 1;
    const idleFloat = Math.sin(state.clockTime * 2.4) * 0.045;
    bagRig.root.position.set(state.introBaseX || 0, (state.introBaseY || -0.8) + idleFloat, 0);
    bagRig.root.scale.setScalar(baseScale);
    bagRig.root.rotation.y = -0.22 + Math.sin(state.clockTime * 1.4) * 0.08 + state.smoothMouseX * 0.12;
    bagRig.root.rotation.x = 0.08 + state.smoothMouseY * 0.06;
    bagRig.setOpenState({
      open: state.introOpen,
      zip: state.introZip,
      pocket: state.introPocket,
    });

    if (floatersRig) floatersRig.root.visible = false;
    heroHalo.visible = false;

    const visibleItems = itemCollection.items.filter(i => i.group.visible);
    const count = visibleItems.length;
    for (let i = 0; i < count; i++) {
      const angle = (i / Math.max(1, count)) * Math.PI * 2 + state.introOrbit;
      const spreadR = baseScale * (1.46 * state.introItemSpread);
      const liftY = baseScale * (1.15 + state.introItemLift * (1.45 + (i % 2) * 0.25));
      visibleItems[i].group.position.set(
        bagRig.root.position.x + Math.cos(angle) * spreadR,
        bagRig.root.position.y + liftY + Math.sin(state.clockTime * 2.8 + i) * 0.05,
        Math.sin(angle) * spreadR * 0.55 + 0.45
      );
      visibleItems[i].group.scale.setScalar(baseScale * 0.84 * state.introItemLift);
      visibleItems[i].group.rotation.y += dt * 1.7;
      visibleItems[i].group.rotation.x = Math.sin(state.clockTime * 1.8 + i) * 0.2;
    }
  }

  let rafId = 0;
  let lastTick = performance.now();

  function tick(now) {
    if (state.disposed) return;
    rafId = requestAnimationFrame(tick);

    if (state.tabHidden || !state.inViewport || state.contextLost) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTick) / 1000));
    lastTick = now;
    state.clockTime += dt;

    state.smoothMouseX = THREE.MathUtils.lerp(state.smoothMouseX, state.mouseX, Math.min(1, dt * 6));
    state.smoothMouseY = THREE.MathUtils.lerp(state.smoothMouseY, state.mouseY, Math.min(1, dt * 6));

    if (state.mode === "intro") {
      updateIntroFrame(dt);
    } else {
      updatePersistentFrame(dt);
    }

    renderer.render(scene, camera);
  }

  function disposeAll() {
    if (state.disposed) return;
    state.disposed = true;
    cancelAnimationFrame(rafId);

    for (const st of scrollTriggers) st.kill();
    scrollTriggers = [];
    if (introTl) introTl.kill();
    if (passThroughTween) passThroughTween.kill();
    if (celebrateTween) celebrateTween.kill();
    if (bounceTween) bounceTween.kill();
    if (dropTl) dropTl.kill();

    unlockScroll();
    themeObserver.disconnect();
    io.disconnect();

    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("scroll", markRectsDirty);
    window.removeEventListener("hashchange", handleHashChange);
    window.removeEventListener("resize", handleResize);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    document.removeEventListener("keydown", handleKeyDown);
    document.removeEventListener("click", handleDocumentClick);
    document.removeEventListener("change", handleFormAndFilterChange);
    document.removeEventListener("pointerover", handleOpportunityHover);
    document.removeEventListener("focusin", handleOpportunityHover);
    if (supportsHoverPointer) {
      document.removeEventListener("pointermove", handleCardPointerMove);
      document.removeEventListener("pointerleave", handleDocumentPointerLeave);
      document.removeEventListener("pointerout", handleDocumentPointerOut);
    }
    canvas.removeEventListener("webglcontextlost", handleContextLost);
    canvas.removeEventListener("webglcontextrestored", handleContextRestored);

    bagRig.dispose();
    itemCollection.dispose();
    if (dropItemClone) dropItemClone.dispose();
    if (floatersRig) floatersRig.dispose();
    heroHaloGeo.dispose();
    heroHaloMat.dispose();
    renderer.dispose();

    document.documentElement.classList.remove("pb-3d-ready", "pb-intro-locked", "pb-tilt-enabled");
    canvas.remove();
    if (introBackdrop) introBackdrop.remove();
    if (introUi) introUi.remove();
  }

  const handleReducedMotionChange = e => {
    if (e.matches) disposeAll();
  };
  reducedMotionQuery.addEventListener?.("change", handleReducedMotionChange);
  window.addEventListener("pagehide", disposeAll, { once: true });

  setupBridgeMotif();
  setupCardTilt();

  let seenIntro = false;
  try {
    seenIntro = Boolean(sessionStorage.getItem(BAG_3D_CONFIG.intro.storageKey));
  } catch {}

  const currentView = getActiveView();
  const shouldPlayIntro =
    BAG_3D_CONFIG.features.intro &&
    !seenIntro &&
    (currentView === "welcome" || currentView === "guide");

  // Yield before compiling GLSL programs so intro GSAP timer runs on already-warm shaders cleanly
  await nextFrameYield();
  heroHalo.visible = true;
  for (const item of itemCollection.items) item.group.visible = true;
  renderer.compile(scene, camera);
  heroHalo.visible = false;
  for (const item of itemCollection.items) item.group.visible = false;
  await nextFrameYield();

  if (state.disposed) return;

  if (shouldPlayIntro) {
    playIntro();
  } else {
    state.mode = "persistent";
    ensureFloatersRig();
    document.documentElement.classList.add("pb-3d-ready");
    canvas.classList.add("is-active");
    refreshRectCache();
    rebuildScrollTriggers();
  }

  rafId = requestAnimationFrame(tick);

  window.PATHBRIDGE_3D = {
    config: BAG_3D_CONFIG,
    skipIntro: () => finishIntroToPersistent(true),
    triggerSaveDrop,
    dispose: disposeAll,
  };
}

initPathBridge3D().catch(() => {
  document.documentElement.classList.remove("pb-intro-locked", "pb-3d-ready");
  document.getElementById("pb-webgl-canvas")?.remove();
  document.getElementById("pb-intro-backdrop")?.remove();
  document.getElementById("pb-intro-ui")?.remove();
});
