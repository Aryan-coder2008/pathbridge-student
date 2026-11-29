# PathBridge

PathBridge is a student opportunity discovery prototype. Students can create a local profile, browse sample opportunities, save listings, and use type-specific practice checklists.

## Live website

- **GitHub Pages:** https://aryan-coder2008.github.io/pathbridge-student/
- **Vercel:** https://pathbridge-student.vercel.app/

The app is static and keeps profile and planner data in the browser. Current opportunities and deadlines are fictional demo data; verify requirements with official sources before applying to real opportunities.

## 3D Backpack Experience

PathBridge layers an optional procedural Three.js + GSAP ScrollTrigger backpack journey across **Welcome -> How it works -> Profile -> Matches -> Saved**:

- **How it loads:** [bag-3d-boot.js](bag-3d-boot.js) waits until after first paint (`requestAnimationFrame` + `requestIdleCallback`), checks `prefers-reduced-motion` and WebGL availability, and dynamically imports [bag-3d.js](bag-3d.js) and [bag-3d-models.js](bag-3d-models.js) with pinned CDN ESM versions (`three@0.187.0` and `gsap@3.15.1`) declared in [index.html](index.html).
- **Intro & persistent journey:** First-time tab visits play a skippable ~2.2s (`~1.7s` on mobile) backpack-opening intro with a keyboard-focusable **Skip intro** button (`sessionStorage` prevents replays on refresh). A single shared `WebGLRenderer` canvas (`aria-hidden="true"`, `pointer-events: none`) renders dedicated interactive 3D stages across Hero, `#guide`, Student Profile (`.profile-art` reacting to form steps), Profile Ready (`.ready-art` celebratory orbit), View Opportunities (`.dashboard-art` turntable & card hover spotlight), and `#planner` (save-drop arc and checklist bounce), with live light/dark recoloring.
- **How to tweak or disable:** Edit `BAG_3D_CONFIG` at the top of [bag-3d.js](bag-3d.js) to set `enabled: false`, toggle individual entries under `features` (`intro`, `scrollBag`, `sectionTransitions`, `heroFloaters`, `cardTilt`, `bridgeMotif`, `saveDrop`, `profileReactions`, `readyCelebration`, `dashboardSpotlight`), adjust `intro.duration` / `parallax` / `colors`, or tune `mobile` overrides. Setting OS/browser `prefers-reduced-motion: reduce` automatically disables the 3D scene and displays lightweight static fallbacks.
