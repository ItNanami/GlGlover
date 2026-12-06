import * as THREE from 'three';
import type { BlackCityBuildingSpec } from './dreamscape3dLogic';

export interface DreamscapeMaterials {
  concreteMat: THREE.MeshStandardMaterial;
  galvanizedSteelMat: THREE.MeshStandardMaterial;
  liquidChromeMat: THREE.MeshPhysicalMaterial;
  shelterGlassMat: THREE.MeshPhysicalMaterial;
  warmWoodMat: THREE.MeshStandardMaterial;
  cobaltSignMat: THREE.MeshStandardMaterial;
  ceramicInsulatorMat: THREE.MeshStandardMaterial;
  streetLampGlowMat: THREE.MeshStandardMaterial;
  crimsonCoreMat: THREE.MeshStandardMaterial;
  ocularBeadMat: THREE.MeshStandardMaterial;
  cableMat: THREE.MeshStandardMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  arrowSignFaceMat: THREE.MeshStandardMaterial;
  busStopSignFaceMat: THREE.MeshStandardMaterial;
  vendingFrontMat: THREE.MeshStandardMaterial;
  vendingChassisMat: THREE.MeshStandardMaterial;
  pedTriangleSignMat: THREE.MeshStandardMaterial;
  streetNameplateMat: THREE.MeshStandardMaterial;
  payphoneHeaderMat: THREE.MeshStandardMaterial;
  payphoneGreenMat: THREE.MeshStandardMaterial;
  mirrorOrangeMat: THREE.MeshStandardMaterial;
  signalHousingMat: THREE.MeshStandardMaterial;
  guardrailWhiteMat: THREE.MeshStandardMaterial;
}

export interface TrafficSignalLamps {
  nsRed: THREE.MeshStandardMaterial;
  nsYellow: THREE.MeshStandardMaterial;
  nsGreen: THREE.MeshStandardMaterial;
  ewRed: THREE.MeshStandardMaterial;
  ewYellow: THREE.MeshStandardMaterial;
  ewGreen: THREE.MeshStandardMaterial;
  pedNsGo: THREE.MeshStandardMaterial;
  pedNsStop: THREE.MeshStandardMaterial;
  pedEwGo: THREE.MeshStandardMaterial;
  pedEwStop: THREE.MeshStandardMaterial;
}

export interface BlackCityResult {
  group: THREE.Group;
  blackCityMat: THREE.MeshStandardMaterial;
  roofAccentMat: THREE.MeshStandardMaterial;
}

/**
 * Builds the surrounding unlit black urban skyline ("Tòa đen, không có ánh sáng"):
 * Pure matte obsidian/pitch-black architectural silhouettes with multi-tier setbacks,
 * rooftop penthouses, water tanks, and antenna spires—zero glowing windows or lights.
 */
export function buildBlackCitySkylineInstanced(
  specs: BlackCityBuildingSpec[],
  disposables: Array<{ dispose: () => void }>
): BlackCityResult {
  const group = new THREE.Group();

  // Matte pitch-black concrete/steel silhouettes: zero emissive, ultra-matte so buildings stay stark black
  const blackCityMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, // Tinted per-instance to ultra-dark obsidian shades
    roughness: 0.99,
    metalness: 0.0,
    envMapIntensity: 0.03,
  });
  const roofAccentMat = new THREE.MeshStandardMaterial({
    color: 0x030408,
    roughness: 0.98,
    metalness: 0.0,
    envMapIntensity: 0.03,
  });

  const mainBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const setbackGeo = new THREE.BoxGeometry(1, 1, 1);
  const penthouseGeo = new THREE.BoxGeometry(1, 1, 1);
  const tankGeo = new THREE.CylinderGeometry(0.42, 0.42, 1, 10);
  const spireGeo = new THREE.CylinderGeometry(0.05, 0.16, 1, 8);

  disposables.push(
    blackCityMat,
    roofAccentMat,
    mainBoxGeo,
    setbackGeo,
    penthouseGeo,
    tankGeo,
    spireGeo
  );

  const setbackSpecs = specs.filter((b) => b.hasSetback);
  const penthouseSpecs = specs.filter((b) => b.roofFeature === 'penthouse');
  const tankSpecs = specs.filter((b) => b.roofFeature === 'tank');
  const spireSpecs = specs.filter((b) => b.roofFeature === 'spire');

  const mainMesh = new THREE.InstancedMesh(mainBoxGeo, blackCityMat, specs.length);
  const setbackMesh = new THREE.InstancedMesh(
    setbackGeo,
    blackCityMat,
    Math.max(1, setbackSpecs.length)
  );
  const penthouseMesh = new THREE.InstancedMesh(
    penthouseGeo,
    roofAccentMat,
    Math.max(1, penthouseSpecs.length)
  );
  const tankMesh = new THREE.InstancedMesh(
    tankGeo,
    roofAccentMat,
    Math.max(1, tankSpecs.length)
  );
  const spireMesh = new THREE.InstancedMesh(
    spireGeo,
    roofAccentMat,
    Math.max(1, spireSpecs.length)
  );

  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const euler = new THREE.Euler();
  const col = new THREE.Color();

  // Layer 1: Primary dark skyscraper masses
  specs.forEach((b, i) => {
    euler.set(0, b.rotationY, 0);
    quat.setFromEuler(euler);
    pos.set(b.x, b.height / 2, b.z);
    scale.set(b.width, b.height, b.depth);
    mat4.compose(pos, quat, scale);
    mainMesh.setMatrixAt(i, mat4);

    // Subtle matte pitch-black variation (#020306 .. #07080e), completely unlit
    const baseVal = 0.011 * b.shade;
    col.setRGB(baseVal * 0.85, baseVal * 0.9, baseVal * 1.12);
    mainMesh.setColorAt(i, col);
  });
  mainMesh.instanceMatrix.needsUpdate = true;
  if (mainMesh.instanceColor) mainMesh.instanceColor.needsUpdate = true;
  mainMesh.computeBoundingSphere();
  group.add(mainMesh);

  // Layer 2: Upper architectural setback tiers (composite silhouette depth)
  setbackSpecs.forEach((b, i) => {
    euler.set(0, b.rotationY, 0);
    quat.setFromEuler(euler);
    pos.set(b.x, b.height + b.setbackHeight / 2 - 0.1, b.z);
    scale.set(b.setbackWidth, b.setbackHeight, b.setbackDepth);
    mat4.compose(pos, quat, scale);
    setbackMesh.setMatrixAt(i, mat4);

    const baseVal = 0.008 * b.shade;
    col.setRGB(baseVal * 0.85, baseVal * 0.9, baseVal * 1.1);
    setbackMesh.setColorAt(i, col);
  });
  setbackMesh.count = setbackSpecs.length;
  setbackMesh.instanceMatrix.needsUpdate = true;
  if (setbackMesh.instanceColor) setbackMesh.instanceColor.needsUpdate = true;
  setbackMesh.computeBoundingSphere();
  group.add(setbackMesh);

  // Layer 3a: Rooftop mechanical penthouses
  penthouseSpecs.forEach((b, i) => {
    const topY = b.height + (b.hasSetback ? b.setbackHeight : 0);
    const pw = (b.hasSetback ? b.setbackWidth : b.width) * 0.44;
    const pd = (b.hasSetback ? b.setbackDepth : b.depth) * 0.44;
    const ph = 2.6 + (b.id % 3) * 0.8;
    euler.set(0, b.rotationY, 0);
    quat.setFromEuler(euler);
    pos.set(b.x, topY + ph / 2 - 0.05, b.z);
    scale.set(pw, ph, pd);
    mat4.compose(pos, quat, scale);
    penthouseMesh.setMatrixAt(i, mat4);
  });
  penthouseMesh.count = penthouseSpecs.length;
  penthouseMesh.instanceMatrix.needsUpdate = true;
  penthouseMesh.computeBoundingSphere();
  group.add(penthouseMesh);

  // Layer 3b: Rooftop unlit cylindrical water tanks
  tankSpecs.forEach((b, i) => {
    const topY = b.height + (b.hasSetback ? b.setbackHeight : 0);
    const radius = Math.min(b.width, b.depth) * 0.18;
    const th = 2.8;
    quat.identity();
    pos.set(b.x + radius * 0.6, topY + th / 2 - 0.05, b.z - radius * 0.5);
    scale.set(radius * 2, th, radius * 2);
    mat4.compose(pos, quat, scale);
    tankMesh.setMatrixAt(i, mat4);
  });
  tankMesh.count = tankSpecs.length;
  tankMesh.instanceMatrix.needsUpdate = true;
  tankMesh.computeBoundingSphere();
  group.add(tankMesh);

  // Layer 3c: Rooftop unlit broadcast/lightning spires
  spireSpecs.forEach((b, i) => {
    const topY = b.height + (b.hasSetback ? b.setbackHeight : 0);
    const sh = 7.5 + (b.id % 4) * 2.4;
    quat.identity();
    pos.set(b.x, topY + sh / 2 - 0.1, b.z);
    scale.set(1, sh, 1);
    mat4.compose(pos, quat, scale);
    spireMesh.setMatrixAt(i, mat4);
  });
  spireMesh.count = spireSpecs.length;
  spireMesh.instanceMatrix.needsUpdate = true;
  spireMesh.computeBoundingSphere();
  group.add(spireMesh);

  return { group, blackCityMat, roofAccentMat };
}

/**
 * Composite 10-part Japanese 4-way Traffic Signal Gantry with active Red/Yellow/Green lenses,
 * cantilevered arm over the intersection, street nameplate, and pedestrian Walk/Stop box.
 */
export function buildTrafficSignalGantry(
  axis: 'NS' | 'EW',
  mats: DreamscapeMaterials,
  lamps: TrafficSignalLamps,
  isSoftwareGl: boolean,
  sharedGeos: {
    contactShadowGeo: THREE.BufferGeometry;
    poleGeo: THREE.BufferGeometry;
    baseFlangeGeo: THREE.BufferGeometry;
    boomArmGeo: THREE.BufferGeometry;
    housingGeo: THREE.BufferGeometry;
    visorGeo: THREE.BufferGeometry;
    lensGeo: THREE.BufferGeometry;
    nameplateGeo: THREE.BufferGeometry;
    pedBoxGeo: THREE.BufferGeometry;
    pedLensGeo: THREE.BufferGeometry;
  }
): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(sharedGeos.contactShadowGeo, mats.shadowMat);
  shadow.scale.setScalar(0.85);
  shadow.position.y = 0.03;
  group.add(shadow);

  const flange = new THREE.Mesh(sharedGeos.baseFlangeGeo, mats.concreteMat);
  flange.position.y = 0.16;
  group.add(flange);

  const mast = new THREE.Mesh(sharedGeos.poleGeo, mats.galvanizedSteelMat);
  mast.position.y = 3.65;
  mast.castShadow = !isSoftwareGl;
  group.add(mast);

  // Horizontal cantilevered boom projecting into the intersection (+X local)
  const boom = new THREE.Mesh(sharedGeos.boomArmGeo, mats.galvanizedSteelMat);
  boom.rotation.z = Math.PI / 2;
  boom.position.set(2.35, 6.25, 0);
  group.add(boom);

  // Street Nameplate mounted on the boom
  const nameplate = new THREE.Mesh(sharedGeos.nameplateGeo, [
    mats.galvanizedSteelMat,
    mats.galvanizedSteelMat,
    mats.galvanizedSteelMat,
    mats.galvanizedSteelMat,
    mats.streetNameplateMat,
    mats.streetNameplateMat,
  ]);
  nameplate.position.set(1.55, 6.72, 0);
  group.add(nameplate);

  // 3-Lens Horizontal Japanese Traffic Light Box
  const housing = new THREE.Mesh(sharedGeos.housingGeo, mats.signalHousingMat);
  housing.position.set(3.55, 6.25, 0.16);
  group.add(housing);

  const greenMat = axis === 'NS' ? lamps.nsGreen : lamps.ewGreen;
  const yellowMat = axis === 'NS' ? lamps.nsYellow : lamps.ewYellow;
  const redMat = axis === 'NS' ? lamps.nsRed : lamps.ewRed;

  const lensSpecs: Array<{ dx: number; mat: THREE.MeshStandardMaterial }> = [
    { dx: -0.48, mat: greenMat },
    { dx: 0, mat: yellowMat },
    { dx: 0.48, mat: redMat },
  ];

  lensSpecs.forEach(({ dx, mat }) => {
    const lens = new THREE.Mesh(sharedGeos.lensGeo, mat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(3.55 + dx, 6.25, 0.34);
    group.add(lens);

    const visor = new THREE.Mesh(sharedGeos.visorGeo, mats.signalHousingMat);
    visor.rotation.x = Math.PI / 2;
    visor.position.set(3.55 + dx, 6.32, 0.44);
    group.add(visor);
  });

  // Lower Pedestrian Walk / Stop Signal Box
  const pedBox = new THREE.Mesh(sharedGeos.pedBoxGeo, mats.signalHousingMat);
  pedBox.position.set(0.32, 3.1, 0.14);
  group.add(pedBox);

  const pedStopLens = new THREE.Mesh(
    sharedGeos.pedLensGeo,
    axis === 'NS' ? lamps.pedNsStop : lamps.pedEwStop
  );
  pedStopLens.position.set(0.32, 3.32, 0.28);
  group.add(pedStopLens);

  const pedGoLens = new THREE.Mesh(
    sharedGeos.pedLensGeo,
    axis === 'NS' ? lamps.pedNsGo : lamps.pedEwGo
  );
  pedGoLens.position.set(0.32, 2.88, 0.28);
  group.add(pedGoLens);

  return group;
}

/**
 * Corner Landmark 2 (NE Corner): Japanese Public Telephone Booth (公衆電話 04:44)
 * + Classic Orange-Hooded Convex Road Mirror (Gương Cầu Lồi).
 */
export function buildPayphoneCorner(
  mats: DreamscapeMaterials,
  isSoftwareGl: boolean,
  disposables: Array<{ dispose: () => void }>,
  contactShadowGeo: THREE.BufferGeometry
): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(contactShadowGeo, mats.shadowMat);
  shadow.scale.setScalar(1.85);
  shadow.position.y = 0.032;
  group.add(shadow);

  // Raised concrete base pad
  const padGeo = new THREE.BoxGeometry(2.4, 0.12, 2.2);
  const pad = new THREE.Mesh(padGeo, mats.concreteMat);
  pad.position.y = 0.06;
  pad.receiveShadow = true;
  group.add(pad);

  // 4 Structural corner mullions of the booth
  const mullionGeo = new THREE.BoxGeometry(0.08, 2.38, 0.08);
  const corners: Array<[number, number]> = [
    [-0.56, -0.56],
    [0.56, -0.56],
    [-0.56, 0.56],
    [0.56, 0.56],
  ];
  corners.forEach(([cx, cz]) => {
    const m = new THREE.Mesh(mullionGeo, mats.cobaltSignMat);
    m.position.set(cx, 1.31, cz);
    m.castShadow = !isSoftwareGl;
    group.add(m);
  });

  // Lower solid skirt & 3 translucent glass enclosure walls
  const skirtGeo = new THREE.BoxGeometry(1.16, 0.62, 1.16);
  const skirt = new THREE.Mesh(skirtGeo, mats.galvanizedSteelMat);
  skirt.position.set(0, 0.43, 0);
  group.add(skirt);

  const glassSideGeo = new THREE.BoxGeometry(1.06, 1.66, 0.035);
  const backGlass = new THREE.Mesh(glassSideGeo, mats.shelterGlassMat);
  backGlass.position.set(0, 1.56, -0.55);
  backGlass.renderOrder = 2;
  group.add(backGlass);

  const leftGlass = new THREE.Mesh(glassSideGeo, mats.shelterGlassMat);
  leftGlass.rotation.y = Math.PI / 2;
  leftGlass.position.set(-0.55, 1.56, 0);
  leftGlass.renderOrder = 2;
  group.add(leftGlass);

  const rightGlass = new THREE.Mesh(glassSideGeo, mats.shelterGlassMat);
  rightGlass.rotation.y = Math.PI / 2;
  rightGlass.position.set(0.55, 1.56, 0);
  rightGlass.renderOrder = 2;
  group.add(rightGlass);

  // Illuminated Roof Signbox (公衆電話 04:44)
  const roofBoxGeo = new THREE.BoxGeometry(1.28, 0.34, 1.28);
  const roofBox = new THREE.Mesh(roofBoxGeo, [
    mats.payphoneHeaderMat,
    mats.payphoneHeaderMat,
    mats.cobaltSignMat,
    mats.streetLampGlowMat, // Glowing ceiling underside
    mats.payphoneHeaderMat,
    mats.payphoneHeaderMat,
  ]);
  roofBox.position.set(0, 2.58, 0);
  group.add(roofBox);

  // Interior Green Japanese Payphone Unit & Pedestal
  const shelfGeo = new THREE.BoxGeometry(0.68, 0.06, 0.38);
  const shelf = new THREE.Mesh(shelfGeo, mats.galvanizedSteelMat);
  shelf.position.set(0, 1.12, -0.26);
  group.add(shelf);

  const phoneBodyGeo = new THREE.BoxGeometry(0.32, 0.44, 0.24);
  const phoneBody = new THREE.Mesh(phoneBodyGeo, mats.payphoneGreenMat);
  phoneBody.position.set(0, 1.46, -0.32);
  group.add(phoneBody);

  // Adjacent Japanese Orange-Hooded Convex Traffic Mirror (Gương Cầu Lồi)
  const mirrorPoleGeo = new THREE.CylinderGeometry(0.045, 0.055, 3.25, 10);
  const mirrorPole = new THREE.Mesh(mirrorPoleGeo, mats.galvanizedSteelMat);
  mirrorPole.position.set(-1.35, 1.62, 0.52);
  group.add(mirrorPole);

  const mirrorHoodGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.14, 24);
  const mirrorHood = new THREE.Mesh(mirrorHoodGeo, mats.mirrorOrangeMat);
  mirrorHood.rotation.x = Math.PI / 2;
  mirrorHood.rotation.z = -0.35;
  mirrorHood.position.set(-1.32, 3.05, 0.6);
  group.add(mirrorHood);

  const mirrorLensGeo = new THREE.SphereGeometry(0.4, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.32);
  const mirrorLens = new THREE.Mesh(mirrorLensGeo, mats.liquidChromeMat);
  mirrorLens.rotation.x = Math.PI / 2;
  mirrorLens.rotation.z = -0.35;
  mirrorLens.position.set(-1.3, 3.05, 0.58);
  group.add(mirrorLens);

  disposables.push(
    padGeo,
    mullionGeo,
    skirtGeo,
    glassSideGeo,
    roofBoxGeo,
    shelfGeo,
    phoneBodyGeo,
    mirrorPoleGeo,
    mirrorHoodGeo,
    mirrorLensGeo
  );

  return group;
}

/**
 * Corner Landmark 3 & 4 Furniture: Japanese Pedestrian Steel Guardrails,
 * Curbside Rest Bench & Illuminated 04:44 Vending Kiosk.
 */
export function buildStreetGuardrailSection(
  length: number,
  mats: DreamscapeMaterials,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const group = new THREE.Group();
  const postCount = Math.max(2, Math.round(length / 1.8) + 1);
  const postGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.88, 10);
  const railGeo = new THREE.CylinderGeometry(0.03, 0.03, length, 10);
  railGeo.rotateZ(Math.PI / 2);

  for (let i = 0; i < postCount; i++) {
    const t = i / (postCount - 1) - 0.5;
    const post = new THREE.Mesh(postGeo, mats.guardrailWhiteMat);
    post.position.set(t * length, 0.44, 0);
    group.add(post);
  }

  const topRail = new THREE.Mesh(railGeo, mats.guardrailWhiteMat);
  topRail.position.y = 0.8;
  group.add(topRail);

  const midRail = new THREE.Mesh(railGeo, mats.cobaltSignMat);
  midRail.position.y = 0.45;
  group.add(midRail);

  disposables.push(postGeo, railGeo);
  return group;
}
