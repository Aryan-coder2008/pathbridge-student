/**
 * Procedural WebGL geometries and materials for PathBridge 3D backpack,
 * opportunity items, and ambient hero floaters. Zero external model files.
 */

export function createContactShadowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size * 0.5, size * 0.5, size * 0.08,
    size * 0.5, size * 0.5, size * 0.5
  );
  grad.addColorStop(0.0, "rgba(14, 34, 32, 0.42)");
  grad.addColorStop(0.45, "rgba(14, 34, 32, 0.2)");
  grad.addColorStop(0.8, "rgba(14, 34, 32, 0.06)");
  grad.addColorStop(1.0, "rgba(14, 34, 32, 0.0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function makeMat(THREE, props) {
  const { roughness, metalness, satin, shininess = 32, specular = 0xffe4aa, ...rest } = props;
  if (satin || (metalness && metalness > 0.25)) {
    return new THREE.MeshPhongMaterial({
      shininess,
      specular,
      ...rest,
    });
  }
  return new THREE.MeshLambertMaterial({
    ...rest,
  });
}

function makeRoundedBox(THREE, RoundedBoxGeometry, w, h, d, segs, radius) {
  if (RoundedBoxGeometry) {
    return new RoundedBoxGeometry(w, h, d, segs, radius);
  }
  return new THREE.BoxGeometry(w, h, d, segs, segs, segs);
}

/**
 * Computes zipper slider position along the upper front arch.
 * @param {number} angle Angle in radians from left (PI) to right (0), PI/2 = apex.
 */
function zipperArchTransform(angle) {
  const rx = 0.58;
  const ry = 0.31;
  const x = Math.cos(angle) * rx;
  const y = 1.07 + Math.sin(angle) * ry;
  const z = 0.39 - Math.pow(Math.cos(angle), 2) * 0.12;
  const tangentAngle = Math.atan2(Math.cos(angle) * ry, -Math.sin(angle) * rx);
  return { x, y, z, rz: tangentAngle };
}

export function createBackpackRig({ THREE, RoundedBoxGeometry }, palette, quality = {}) {
  const seg = quality.segments ?? 3;
  const rSeg = quality.radialSegments ?? 18;
  const geos = [];
  const mats = {};
  const textures = [];

  const trackGeo = g => { geos.push(g); return g; };

  mats.bag = makeMat(THREE, {
    color: palette.bag,
    roughness: 0.84,
    metalness: 0.04,
    satin: true,
    specular: 0x233b36,
    shininess: 16,
  });
  mats.bagTrim = makeMat(THREE, { color: palette.bagTrim, roughness: 0.86, metalness: 0.04 });
  mats.lining = makeMat(THREE, {
    color: palette.lining,
    emissive: palette.liningGlow,
    emissiveIntensity: 0.28,
    roughness: 0.88,
    metalness: 0.02,
  });
  mats.brass = makeMat(THREE, { color: palette.brass, roughness: 0.42, metalness: 0.48 });
  mats.leather = makeMat(THREE, { color: palette.leather, roughness: 0.72, metalness: 0.06 });
  mats.patch = makeMat(THREE, { color: palette.patch, roughness: 0.86, metalness: 0.02 });
  mats.shadow = new THREE.MeshBasicMaterial({
    color: palette.shadowTint,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });

  const shadowCanvas = createContactShadowTexture();
  if (shadowCanvas) {
    const tex = new THREE.CanvasTexture(shadowCanvas);
    textures.push(tex);
    mats.shadow.map = tex;
  }

  const root = new THREE.Group();
  root.name = "StudentBackpack";

  // Ground contact shadow positioned just under the bag
  const shadowMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.55, 1.9)), mats.shadow);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, -0.08, -0.02);
  root.add(shadowMesh);

  // Body assembly centered slightly above ground shadow
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.06;
  root.add(bodyGroup);

  // Main lower bucket shell
  const lowerBody = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 1.54, 1.14, 0.86, seg, 0.19)),
    mats.bag
  );
  lowerBody.position.set(0, 0.57, 0);
  bodyGroup.add(lowerBody);

  // Soft interior lining cushion visible once lid opens
  const interiorPad = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 1.24, 0.2, 0.62, Math.max(1, seg - 1), 0.08)),
    mats.lining
  );
  interiorPad.position.set(0, 1.07, 0.02);
  bodyGroup.add(interiorPad);

  // Interior opening bezel rim
  const collarTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.56, 0.065, Math.max(6, seg * 3), rSeg)),
    mats.bagTrim
  );
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.scale.set(1.24, 0.72, 1);
  collarTrim.position.set(0, 1.11, 0);
  bodyGroup.add(collarTrim);

  // Articulated upper dome / flap hinged along the rear top seam
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 1.08, -0.35);
  bodyGroup.add(flapPivot);

  const upperDome = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 1.48, 0.56, 0.82, seg, 0.25)),
    mats.bag
  );
  upperDome.position.set(0, 0.14, 0.35);
  flapPivot.add(upperDome);

  // Cream stitched emblem patch on front of upper dome
  const patchBase = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.36, 0.19, 0.045, 1, 0.018)),
    mats.patch
  );
  patchBase.position.set(0, 0.06, 0.76);
  patchBase.rotation.x = -0.14;
  flapPivot.add(patchBase);

  const patchAccent = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.2, 0.035, 0.02, 1, 0.008)),
    mats.bagTrim
  );
  patchAccent.position.set(0, 0.06, 0.785);
  patchAccent.rotation.x = -0.14;
  flapPivot.add(patchAccent);

  // Padded top haul loop
  const haulLoop = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.21, 0.052, Math.max(8, seg * 3), rSeg, Math.PI)),
    mats.bagTrim
  );
  haulLoop.position.set(0, 0.39, 0.22);
  haulLoop.rotation.x = -0.1;
  flapPivot.add(haulLoop);

  // Subtle brass zipper welt recessed cleanly along upper collar rim (avoids floating arch when lid opens)
  const rimWelt = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.575, 0.02, Math.max(6, seg * 2), rSeg)),
    mats.brass
  );
  rimWelt.rotation.x = Math.PI / 2;
  rimWelt.scale.set(1.22, 0.72, 1);
  rimWelt.position.set(0, 1.09, 0.02);
  bodyGroup.add(rimWelt);

  // Twin movable zipper sliders + leather pulls
  function createZipperPull(flipX) {
    const g = new THREE.Group();
    const block = new THREE.Mesh(
      trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.068, 0.082, 0.06, 1, 0.015)),
      mats.brass
    );
    g.add(block);
    const tab = new THREE.Mesh(
      trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.052, 0.17, 0.028, 1, 0.012)),
      mats.leather
    );
    tab.position.set(flipX * 0.012, -0.11, 0.022);
    tab.rotation.z = flipX * -0.12;
    tab.rotation.x = 0.14;
    g.add(tab);
    bodyGroup.add(g);
    return g;
  }
  const zipLeft = createZipperPull(-1);
  const zipRight = createZipperPull(1);

  // Expandable zippered front pocket
  const frontPocketGroup = new THREE.Group();
  frontPocketGroup.position.set(0, 0.13, 0.38);
  bodyGroup.add(frontPocketGroup);

  const frontPocket = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 1.08, 0.72, 0.28, seg, 0.11)),
    mats.bag
  );
  frontPocket.position.set(0, 0.36, 0.13);
  frontPocketGroup.add(frontPocket);

  // Fine raised piping makes the padded front pocket read as a separate layer.
  const pocketPipingCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.43, 0.08, 0.274),
    new THREE.Vector3(-0.49, 0.14, 0.274),
    new THREE.Vector3(-0.49, 0.58, 0.274),
    new THREE.Vector3(-0.42, 0.66, 0.274),
    new THREE.Vector3(0, 0.68, 0.274),
    new THREE.Vector3(0.42, 0.66, 0.274),
    new THREE.Vector3(0.49, 0.58, 0.274),
    new THREE.Vector3(0.49, 0.14, 0.274),
    new THREE.Vector3(0.43, 0.08, 0.274),
    new THREE.Vector3(0, 0.06, 0.274),
  ], true, "centripetal");
  const pocketPiping = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(pocketPipingCurve, 40, 0.009, 5, true)),
    mats.bagTrim
  );
  frontPocketGroup.add(pocketPiping);

  const pocketSeam = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 1.0, 0.032, 0.035, 1, 0.01)),
    mats.brass
  );
  pocketSeam.position.set(0, 0.53, 0.265);
  frontPocketGroup.add(pocketSeam);

  const pocketPull = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.05, 0.15, 0.028, 1, 0.01)),
    mats.leather
  );
  pocketPull.position.set(-0.34, 0.44, 0.29);
  pocketPull.rotation.z = 0.06;
  frontPocketGroup.add(pocketPull);

  // Side elastic water-bottle pockets (left & right)
  const sidePocketGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.16, 0.56, Math.max(10, rSeg)));
  const sideCuffGeo = trackGeo(new THREE.CylinderGeometry(0.188, 0.188, 0.07, Math.max(10, rSeg)));
  for (const dir of [-1, 1]) {
    const pocket = new THREE.Mesh(sidePocketGeo, mats.bag);
    pocket.scale.set(0.55, 1, 1.18);
    pocket.position.set(dir * 0.76, 0.35, 0.02);
    bodyGroup.add(pocket);

    const cuff = new THREE.Mesh(sideCuffGeo, mats.bagTrim);
    cuff.scale.set(0.56, 1, 1.2);
    cuff.position.set(dir * 0.76, 0.6, 0.02);
    bodyGroup.add(cuff);
  }

  // Contoured back shoulder straps + brass buckles
  const strapGeo = trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.21, 1.08, 0.09, 1, 0.038));
  const strapTabGeo = trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.17, 0.075, 0.055, 1, 0.012));
  for (const dir of [-1, 1]) {
    const strap = new THREE.Mesh(strapGeo, mats.bagTrim);
    strap.position.set(dir * 0.43, 0.66, -0.45);
    strap.rotation.z = dir * -0.07;
    strap.rotation.x = 0.06;
    bodyGroup.add(strap);

    const buckle = new THREE.Mesh(strapTabGeo, mats.brass);
    buckle.position.set(dir * 0.46, 0.25, -0.48);
    bodyGroup.add(buckle);
  }

  function setOpenState({ open = 0, zip = 0, pocket = 0 } = {}) {
    const clampedZip = Math.max(0, Math.min(1, zip));
    const clampedOpen = Math.max(0, Math.min(1, open));
    const clampedPocket = Math.max(0, Math.min(1, pocket));

    const spread = 0.12 + clampedZip * 1.18;
    const leftPos = zipperArchTransform(Math.PI / 2 + spread);
    const rightPos = zipperArchTransform(Math.PI / 2 - spread);

    zipLeft.position.set(leftPos.x, leftPos.y, leftPos.z);
    zipLeft.rotation.z = leftPos.rz * 0.4;
    zipRight.position.set(rightPos.x, rightPos.y, rightPos.z);
    zipRight.rotation.z = rightPos.rz * 0.4;

    flapPivot.rotation.x = -clampedOpen * 1.05;
    flapPivot.position.y = 1.08 + clampedOpen * 0.06;

    frontPocketGroup.rotation.x = clampedPocket * 0.22;
    frontPocketGroup.scale.z = 1 + clampedPocket * 0.26;

    mats.lining.emissiveIntensity = 0.18 + clampedOpen * 0.35;
  }

  setOpenState({ open: 0, zip: 0, pocket: 0 });

  function updatePalette(nextPalette) {
    mats.bag.color.set(nextPalette.bag);
    mats.bagTrim.color.set(nextPalette.bagTrim);
    mats.lining.color.set(nextPalette.lining);
    mats.lining.emissive.set(nextPalette.liningGlow);
    mats.brass.color.set(nextPalette.brass);
    mats.leather.color.set(nextPalette.leather);
    mats.patch.color.set(nextPalette.patch);
    mats.shadow.color.set(nextPalette.shadowTint);
  }

  function dispose() {
    for (const g of geos) g.dispose();
    for (const m of Object.values(mats)) m.dispose();
    for (const t of textures) t.dispose();
  }

  return {
    root,
    bodyGroup,
    flapPivot,
    frontPocketGroup,
    shadowMesh,
    setOpenState,
    updatePalette,
    dispose,
  };
}

/**
 * Builds the 4 procedural matte-pastel opportunity items representing:
 * Scholarship (scroll), Internship (ID badge), Competition (trophy),
 * Learning program (open notebook/book).
 */
export function createOpportunityItems({ THREE, RoundedBoxGeometry }, palette, quality = {}) {
  const seg = Math.max(1, quality.segments ?? 2);
  const rSeg = Math.max(10, quality.radialSegments ?? 16);
  const geos = [];
  const mats = [];
  const trackGeo = g => { geos.push(g); return g; };
  const trackMat = m => { mats.push(m); return m; };

  // 1. Scholarship Scroll
  const scrollGroup = new THREE.Group();
  scrollGroup.name = "ItemScholarship";
  const paperMat = trackMat(makeMat(THREE, { color: palette.itemPaper, roughness: 0.85 }));
  const ribbonMat = trackMat(makeMat(THREE, { color: palette.itemScholarship, roughness: 0.72 }));
  const goldMat = trackMat(makeMat(THREE, { color: palette.itemCompetition, roughness: 0.46, metalness: 0.3 }));

  const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.72, rSeg)), paperMat);
  tube.rotation.z = Math.PI * 0.34;
  scrollGroup.add(tube);

  const ribbon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.128, 0.128, 0.14, rSeg)), ribbonMat);
  ribbon.rotation.z = Math.PI * 0.34;
  scrollGroup.add(ribbon);

  const seal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.045, rSeg)), goldMat);
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0.02, -0.02, 0.13);
  scrollGroup.add(seal);

  // 2. Internship ID Badge
  const badgeGroup = new THREE.Group();
  badgeGroup.name = "ItemInternship";
  const cardMat = trackMat(makeMat(THREE, { color: palette.itemCard, roughness: 0.76 }));
  const accentBlueMat = trackMat(makeMat(THREE, { color: palette.itemInternship, roughness: 0.68 }));
  const clipMat = trackMat(makeMat(THREE, { color: palette.brass, roughness: 0.42, metalness: 0.45 }));

  const cardBody = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.48, 0.64, 0.052, seg, 0.045)),
    cardMat
  );
  badgeGroup.add(cardBody);

  const headerStripe = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.42, 0.12, 0.06, 1, 0.015)),
    accentBlueMat
  );
  headerStripe.position.set(0, 0.21, 0.004);
  badgeGroup.add(headerStripe);

  const avatar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.025, rSeg)),
    accentBlueMat
  );
  avatar.rotation.x = Math.PI / 2;
  avatar.position.set(-0.08, 0.01, 0.024);
  badgeGroup.add(avatar);

  const lineBar = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.28, 0.045, 0.02, 1, 0.008)),
    paperMat
  );
  lineBar.position.set(0.03, -0.15, 0.024);
  badgeGroup.add(lineBar);

  const clip = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.08, 0.02, 6, 14, Math.PI)),
    clipMat
  );
  clip.position.set(0, 0.34, 0);
  badgeGroup.add(clip);

  // 3. Competition Trophy
  const trophyGroup = new THREE.Group();
  trophyGroup.name = "ItemCompetition";
  const baseMat = trackMat(makeMat(THREE, { color: palette.bagTrim, roughness: 0.76 }));

  const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.11, 0.34, rSeg)), goldMat);
  cup.position.y = 0.12;
  trophyGroup.add(cup);

  const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.075, 0.18, Math.max(8, rSeg - 4))), goldMat);
  stem.position.y = -0.11;
  trophyGroup.add(stem);

  const plinth = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.28, 0.12, 0.28, 1, 0.025)),
    baseMat
  );
  plinth.position.y = -0.23;
  trophyGroup.add(plinth);

  const handleGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.024, 6, 12, Math.PI));
  for (const dir of [-1, 1]) {
    const handle = new THREE.Mesh(handleGeo, goldMat);
    handle.position.set(dir * 0.19, 0.14, 0);
    handle.rotation.z = dir * -Math.PI / 2;
    trophyGroup.add(handle);
  }

  // 4. Learning Program Open Book
  const bookGroup = new THREE.Group();
  bookGroup.name = "ItemLearning";
  const coverMat = trackMat(makeMat(THREE, { color: palette.itemLearning, roughness: 0.76 }));

  const spine = new THREE.Mesh(
    trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.08, 0.56, 0.12, 1, 0.02)),
    coverMat
  );
  bookGroup.add(spine);

  const coverGeo = trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.34, 0.56, 0.045, 1, 0.015));
  const pageGeo = trackGeo(makeRoundedBox(THREE, RoundedBoxGeometry, 0.30, 0.51, 0.055, 1, 0.012));

  for (const dir of [-1, 1]) {
    const wing = new THREE.Group();
    wing.rotation.y = dir * -0.44;
    const cover = new THREE.Mesh(coverGeo, coverMat);
    cover.position.set(dir * 0.18, 0, -0.01);
    wing.add(cover);

    const pages = new THREE.Mesh(pageGeo, paperMat);
    pages.position.set(dir * 0.17, 0, 0.028);
    wing.add(pages);
    bookGroup.add(wing);
  }
  bookGroup.rotation.x = 0.22;

  const items = [
    { key: "Scholarship", group: scrollGroup },
    { key: "Internship", group: badgeGroup },
    { key: "Competition", group: trophyGroup },
    { key: "Learning program", group: bookGroup },
  ];

  function updatePalette(nextPalette) {
    paperMat.color.set(nextPalette.itemPaper);
    ribbonMat.color.set(nextPalette.itemScholarship);
    goldMat.color.set(nextPalette.itemCompetition);
    cardMat.color.set(nextPalette.itemCard);
    accentBlueMat.color.set(nextPalette.itemInternship);
    clipMat.color.set(nextPalette.brass);
    baseMat.color.set(nextPalette.bagTrim);
    coverMat.color.set(nextPalette.itemLearning);
  }

  function dispose() {
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
  }

  return { items, updatePalette, dispose };
}

/**
 * Creates 4 faint matte pastel low-poly hero background objects
 * for subtle mouse-parallax depth behind the welcome copy.
 */
export function createHeroFloaters(THREE, palette, quality = {}) {
  const root = new THREE.Group();
  root.name = "HeroFloaters";

  const specs = [
    { geo: new THREE.OctahedronGeometry(0.24, 0), colorKey: "itemScholarship", pos: [-2.45, 1.35, -1.8] },
    { geo: new THREE.TorusGeometry(0.21, 0.065, 8, quality.radialSegments ?? 18), colorKey: "itemInternship", pos: [-0.85, -1.25, -1.5] },
    { geo: new THREE.CylinderGeometry(0.14, 0.14, 0.38, 12), colorKey: "itemCompetition", pos: [-3.1, -0.35, -2.1] },
    { geo: new THREE.TetrahedronGeometry(0.24, 0), colorKey: "itemLearning", pos: [-1.15, 1.55, -2.0] },
  ];

  const entries = specs.map((spec, idx) => {
    const mat = new THREE.MeshLambertMaterial({
      color: palette[spec.colorKey],
      transparent: true,
      opacity: palette.floaterOpacity ?? 0.34,
    });
    const mesh = new THREE.Mesh(spec.geo, mat);
    mesh.position.set(...spec.pos);
    mesh.rotation.set(idx * 0.6, idx * 0.9, idx * 0.3);
    root.add(mesh);
    return {
      mesh,
      mat,
      geo: spec.geo,
      colorKey: spec.colorKey,
      basePos: [...spec.pos],
      phase: idx * 1.4,
    };
  });

  function updatePalette(nextPalette) {
    for (const entry of entries) {
      entry.mat.color.set(nextPalette[entry.colorKey]);
      entry.mat.opacity = nextPalette.floaterOpacity ?? 0.34;
    }
  }

  function dispose() {
    for (const entry of entries) {
      entry.geo.dispose();
      entry.mat.dispose();
    }
  }

  return { root, entries, updatePalette, dispose };
}
