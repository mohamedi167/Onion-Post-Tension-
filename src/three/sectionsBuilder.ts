import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import {
  InteractiveTendon,
  buildAnchorageAssembly,
  createInteractiveTendon,
  createParabolicDrapeCurve,
} from './tendonBuilder';

export interface SectionSceneHandles {
  root: THREE.Group;
  tendons: InteractiveTendon[];
  heroGroup: THREE.Group;
  heroTopSlab: THREE.Mesh;
  heroBottomSlab: THREE.Mesh;
  heroDuctsGroup: THREE.Group;
  heroColumnsGroup: THREE.Group;
  cutawayGroup: THREE.Group;
  rcAssembly: THREE.Group;
  ptAssembly: THREE.Group;
  servicesGroup: THREE.Group;
  serviceArtifacts: THREE.Group[];
  projectsGroup: THREE.Group;
  projectIslands: THREE.Group[];
  processGroup: THREE.Group;
  processNodes: THREE.Mesh[];
  aboutGroup: THREE.Group;
  contactAnchorageGroup: THREE.Group;
  particles: THREE.Points;
  gridFloor: THREE.GridHelper;
  dispose: () => void;
}

export function buildAllSections(
  materials: MaterialLibrary,
  isMobile: boolean
): SectionSceneHandles {
  const root = new THREE.Group();
  const tendons: InteractiveTendon[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];

  const registerTendon = (t: InteractiveTendon, parent: THREE.Object3D) => {
    tendons.push(t);
    parent.add(t.group);
    return t;
  };

  // =========================================================================
  // 0. CONTINUOUS BACKBONE CABLE SPINE (Hero -> Footer Convergence)
  // =========================================================================
  const spineGroup = new THREE.Group();
  root.add(spineGroup);

  const spineOffsets = [-0.36, 0.36];
  spineOffsets.forEach((xOff, idx) => {
    const pts: THREE.Vector3[] = [];
    const totalDepth = -78;
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = THREE.MathUtils.lerp(2.5, totalDepth, t);
      const waveX = xOff + Math.sin(t * Math.PI * 5 + idx) * 0.85;
      const waveZ = -2.8 + Math.cos(t * Math.PI * 4 + idx * 1.4) * 1.1;
      pts.push(new THREE.Vector3(waveX, y, waveZ));
    }
    const spineCurve = new THREE.CatmullRomCurve3(pts);
    const spineTendon = createInteractiveTendon(spineCurve, materials, {
      tubularSegments: isMobile ? 96 : 160,
      wireRadius: 0.026,
      helixPitch: 36,
      slackSag: 0.25,
      hitRadius: 0.3,
      isMobile,
    });
    registerTendon(spineTendon, spineGroup);
  });

  // =========================================================================
  // 1. HERO: FLOATING EXPLODED POST-TENSIONED SLAB (y = 0)
  // =========================================================================
  const heroGroup = new THREE.Group();
  heroGroup.position.set(2.4, 0.1, 0);
  root.add(heroGroup);

  // Lower concrete soffit layer
  const bottomSlabGeo = new THREE.BoxGeometry(5.8, 0.22, 3.8);
  geometries.push(bottomSlabGeo);
  const heroBottomSlab = new THREE.Mesh(bottomSlabGeo, materials.concreteDark);
  heroBottomSlab.position.y = -0.35;
  heroBottomSlab.castShadow = true;
  heroBottomSlab.receiveShadow = true;
  heroGroup.add(heroBottomSlab);

  // Upper concrete cover layer (separates/assembles on load + camber lift)
  const topSlabGeo = new THREE.BoxGeometry(5.8, 0.2, 3.8);
  geometries.push(topSlabGeo);
  const heroTopSlab = new THREE.Mesh(topSlabGeo, materials.concreteCutaway);
  heroTopSlab.position.y = 0.25;
  heroTopSlab.castShadow = true;
  heroTopSlab.receiveShadow = true;
  heroGroup.add(heroTopSlab);

  // Blueprint wireframe outline around slab
  const slabEdgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(5.84, 0.44, 3.84));
  geometries.push(slabEdgesGeo);
  const slabWire = new THREE.LineSegments(slabEdgesGeo, materials.blueprintWire);
  heroGroup.add(slabWire);

  // 4 Structural Columns with drop capitals
  const heroColumnsGroup = new THREE.Group();
  heroGroup.add(heroColumnsGroup);
  const colGeo = new THREE.CylinderGeometry(0.22, 0.24, 2.2, 16);
  const capGeo = new THREE.BoxGeometry(0.85, 0.16, 0.85);
  geometries.push(colGeo, capGeo);

  const colCoords = [
    [-2.2, -1.35],
    [2.2, -1.35],
    [-2.2, 1.35],
    [2.2, 1.35],
  ];
  colCoords.forEach(([cx, cz]) => {
    const col = new THREE.Mesh(colGeo, materials.concreteDark);
    col.position.set(cx, -1.55, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    heroColumnsGroup.add(col);

    const cap = new THREE.Mesh(capGeo, materials.concreteSlab);
    cap.position.set(cx, -0.52, cz);
    heroColumnsGroup.add(cap);
  });

  // Parabolic ducts & 7-wire tendons inside exploded gap
  const heroDuctsGroup = new THREE.Group();
  heroGroup.add(heroDuctsGroup);

  const tendonZPositions = [-1.1, -0.36, 0.36, 1.1];
  tendonZPositions.forEach((zPos, i) => {
    const start = new THREE.Vector3(-2.95, 0.04, zPos);
    const end = new THREE.Vector3(2.95, 0.04, zPos);
    const curve = createParabolicDrapeCurve(start, end, 0.36, 0.16);

    // Corrugated galvanized flat duct around central span
    const ductGeo = new THREE.TubeGeometry(curve, isMobile ? 28 : 44, 0.068, 8, false);
    geometries.push(ductGeo);
    const ductMesh = new THREE.Mesh(ductGeo, materials.galvanizedDuct);
    ductMesh.scale.set(0.82, 0.68, 1.0);
    heroDuctsGroup.add(ductMesh);

    // Realistic 7-wire steel strand protruding through anchorages
    const extendedCurve = createParabolicDrapeCurve(
      new THREE.Vector3(-3.3, 0.04, zPos),
      new THREE.Vector3(3.3, 0.04, zPos),
      0.36,
      0.16
    );
    const tendon = createInteractiveTendon(extendedCurve, materials, {
      tubularSegments: isMobile ? 48 : 80,
      wireRadius: 0.02,
      helixPitch: 16,
      slackSag: 0.42 + (i % 2) * 0.12,
      hitRadius: 0.25,
      isMobile,
    });
    registerTendon(tendon, heroDuctsGroup);

    // Detailed anchorages at both ends
    const leftAnc = buildAnchorageAssembly(materials, 0.68);
    geometries.push(...leftAnc.geometries);
    leftAnc.group.position.set(-2.94, 0.17, zPos);
    leftAnc.group.rotation.y = -Math.PI / 2;
    heroDuctsGroup.add(leftAnc.group);

    const rightAnc = buildAnchorageAssembly(materials, 0.68);
    geometries.push(...rightAnc.geometries);
    rightAnc.group.position.set(2.94, 0.17, zPos);
    rightAnc.group.rotation.y = Math.PI / 2;
    heroDuctsGroup.add(rightAnc.group);
  });

  // Transverse distribution tendon
  const crossCurve = createParabolicDrapeCurve(
    new THREE.Vector3(0, 0.09, -2.15),
    new THREE.Vector3(0, 0.09, 2.15),
    0.24,
    0.12
  );
  registerTendon(
    createInteractiveTendon(crossCurve, materials, {
      tubularSegments: 52,
      wireRadius: 0.018,
      helixPitch: 12,
      slackSag: 0.35,
      isMobile,
    }),
    heroDuctsGroup
  );

  // =========================================================================
  // 2. WHAT IS A PT SLAB: INTERACTIVE 3D CUTAWAY (y = -13.5)
  // =========================================================================
  const cutawayGroup = new THREE.Group();
  cutawayGroup.position.set(2.1, -13.5, 0);
  root.add(cutawayGroup);

  // Conventional RC Slab with deep drop beams
  const rcAssembly = new THREE.Group();
  rcAssembly.position.set(-2.2, 0.35, 0);
  cutawayGroup.add(rcAssembly);

  const rcSlabGeo = new THREE.BoxGeometry(3.2, 0.42, 2.6);
  const rcBeamGeo = new THREE.BoxGeometry(3.2, 0.58, 0.38);
  const rcRebarGeo = new THREE.CylinderGeometry(0.018, 0.018, 3.05, 6);
  rcRebarGeo.rotateZ(Math.PI / 2);
  geometries.push(rcSlabGeo, rcBeamGeo, rcRebarGeo);

  const rcSlabMesh = new THREE.Mesh(rcSlabGeo, materials.concreteDark);
  rcSlabMesh.castShadow = true;
  rcAssembly.add(rcSlabMesh);

  [-0.95, 0.95].forEach((bz) => {
    const beam = new THREE.Mesh(rcBeamGeo, materials.concreteSlab);
    beam.position.set(0, -0.46, bz);
    beam.castShadow = true;
    rcAssembly.add(beam);
  });

  // Dense conventional rebar bars
  for (let r = -1.0; r <= 1.0; r += 0.33) {
    const rebar = new THREE.Mesh(rcRebarGeo, materials.rebarSteel);
    rebar.position.set(0, -0.14, r);
    rcAssembly.add(rebar);
  }

  // Post-Tensioned Thinner Slab with parabolic tendons
  const ptAssembly = new THREE.Group();
  ptAssembly.position.set(2.2, 0.35, 0);
  cutawayGroup.add(ptAssembly);

  const ptSlabGeo = new THREE.BoxGeometry(3.6, 0.24, 2.6);
  geometries.push(ptSlabGeo);
  const ptSlabMesh = new THREE.Mesh(ptSlabGeo, materials.concreteCutaway);
  ptSlabMesh.castShadow = true;
  ptAssembly.add(ptSlabMesh);

  const ptEdges = new THREE.EdgesGeometry(ptSlabGeo);
  geometries.push(ptEdges);
  ptAssembly.add(new THREE.LineSegments(ptEdges, materials.blueprintWire));

  [-0.7, 0, 0.7].forEach((tz) => {
    const ptCurve = createParabolicDrapeCurve(
      new THREE.Vector3(-1.9, 0.04, tz),
      new THREE.Vector3(1.9, 0.04, tz),
      0.22,
      0.08
    );
    const tendon = createInteractiveTendon(ptCurve, materials, {
      tubularSegments: 48,
      wireRadius: 0.019,
      helixPitch: 12,
      slackSag: 0.38,
      isMobile,
    });
    registerTendon(tendon, ptAssembly);

    const ancL = buildAnchorageAssembly(materials, 0.55);
    const ancR = buildAnchorageAssembly(materials, 0.55);
    geometries.push(...ancL.geometries, ...ancR.geometries);
    ancL.group.position.set(-1.82, 0.11, tz);
    ancL.group.rotation.y = -Math.PI / 2;
    ancR.group.position.set(1.82, 0.11, tz);
    ancR.group.rotation.y = Math.PI / 2;
    ptAssembly.add(ancL.group, ancR.group);
  });

  // =========================================================================
  // 3. SERVICES: THREE FLOATING 3D ARTIFACTS (y = -27)
  // =========================================================================
  const servicesGroup = new THREE.Group();
  servicesGroup.position.set(2.2, -27, 0);
  root.add(servicesGroup);

  const serviceArtifacts: THREE.Group[] = [];

  // Artifact A: Post-Tension Design (FEA Contour Mesh + Parabolic Curve)
  const artDesign = new THREE.Group();
  artDesign.position.set(-1.8, 1.3, 0.2);
  const designPlateGeo = new THREE.BoxGeometry(1.7, 0.1, 1.3);
  const designWireGeo = new THREE.WireframeGeometry(new THREE.PlaneGeometry(1.68, 1.28, 6, 5));
  designWireGeo.rotateX(-Math.PI / 2);
  geometries.push(designPlateGeo, designWireGeo);
  artDesign.add(new THREE.Mesh(designPlateGeo, materials.concreteDark));
  const wireOverlay = new THREE.LineSegments(designWireGeo, materials.blueprintWire);
  wireOverlay.position.y = 0.06;
  artDesign.add(wireOverlay);
  const designCurve = createParabolicDrapeCurve(
    new THREE.Vector3(-0.85, 0.12, 0),
    new THREE.Vector3(0.85, 0.12, 0),
    0.18,
    0.1
  );
  registerTendon(
    createInteractiveTendon(designCurve, materials, {
      wireRadius: 0.016,
      helixPitch: 10,
      slackSag: 0.25,
      isMobile,
    }),
    artDesign
  );
  servicesGroup.add(artDesign);
  serviceArtifacts.push(artDesign);

  // Artifact B: Materials & Accessories (Strand Coil + Wedge Anchorage)
  const artMaterials = new THREE.Group();
  artMaterials.position.set(1.6, 0.1, -0.3);
  const coilGeo = new THREE.TorusGeometry(0.65, 0.08, 12, 40);
  geometries.push(coilGeo);
  const coilMesh = new THREE.Mesh(coilGeo, materials.brushedSteel);
  coilMesh.rotation.x = Math.PI / 3;
  artMaterials.add(coilMesh);
  const matAnc = buildAnchorageAssembly(materials, 1.05);
  geometries.push(...matAnc.geometries);
  matAnc.group.position.set(0.3, -0.2, 0.45);
  matAnc.group.rotation.y = 0.5;
  artMaterials.add(matAnc.group);
  servicesGroup.add(artMaterials);
  serviceArtifacts.push(artMaterials);

  // Artifact C: On-Site Execution (Hydraulic Stressing Jack Cylinder)
  const artExec = new THREE.Group();
  artExec.position.set(-0.6, -1.4, 0.4);
  const jackBodyGeo = new THREE.CylinderGeometry(0.28, 0.28, 1.15, 20);
  jackBodyGeo.rotateZ(Math.PI / 2);
  const pistonGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.7, 16);
  pistonGeo.rotateZ(Math.PI / 2);
  const collarGeo = new THREE.TorusGeometry(0.29, 0.03, 10, 24);
  collarGeo.rotateY(Math.PI / 2);
  geometries.push(jackBodyGeo, pistonGeo, collarGeo);
  artExec.add(new THREE.Mesh(jackBodyGeo, materials.crimsonAccent));
  const piston = new THREE.Mesh(pistonGeo, materials.wedgeSteel);
  piston.position.x = 0.75;
  artExec.add(piston);
  const collar = new THREE.Mesh(collarGeo, materials.tensionOrange);
  collar.position.x = 0.48;
  artExec.add(collar);
  const execCurve = createParabolicDrapeCurve(
    new THREE.Vector3(-1.3, 0, 0),
    new THREE.Vector3(1.5, 0, 0),
    0.08,
    0.02
  );
  registerTendon(
    createInteractiveTendon(execCurve, materials, {
      wireRadius: 0.02,
      helixPitch: 12,
      slackSag: 0.18,
      isMobile,
    }),
    artExec
  );
  servicesGroup.add(artExec);
  serviceArtifacts.push(artExec);

  // =========================================================================
  // 4. SELECTED PROJECTS 2026: FOUR ILLUSTRATIVE FLOATING ISLANDS (y = -41)
  // =========================================================================
  const projectsGroup = new THREE.Group();
  projectsGroup.position.set(2.2, -41, 0);
  root.add(projectsGroup);

  const projectIslands: THREE.Group[] = [];
  const islandBaseGeo = new THREE.BoxGeometry(2.1, 0.18, 1.6);
  geometries.push(islandBaseGeo);

  // Island 1: 99 Park Mall (56,000 m² broad commercial podium + canopy)
  const islandMall = new THREE.Group();
  islandMall.position.set(-1.6, 1.35, 0.2);
  islandMall.add(new THREE.Mesh(islandBaseGeo, materials.concreteDark));
  const mallBodyGeo = new THREE.BoxGeometry(1.65, 0.48, 1.15);
  const mallCanopyGeo = new THREE.BoxGeometry(1.85, 0.07, 0.75);
  geometries.push(mallBodyGeo, mallCanopyGeo);
  const mallBody = new THREE.Mesh(mallBodyGeo, materials.concreteSlab);
  mallBody.position.y = 0.33;
  const mallCanopy = new THREE.Mesh(mallCanopyGeo, materials.tensionOrange);
  mallCanopy.position.set(0, 0.62, 0.1);
  islandMall.add(mallBody, mallCanopy);
  projectsGroup.add(islandMall);
  projectIslands.push(islandMall);

  // Island 2: West Clay (25 buildings, 25,000 m²)
  const islandWestClay = new THREE.Group();
  islandWestClay.position.set(1.5, 0.65, -0.3);
  islandWestClay.add(new THREE.Mesh(islandBaseGeo, materials.concreteDark));
  const miniBlockGeo = new THREE.BoxGeometry(0.24, 0.38, 0.24);
  geometries.push(miniBlockGeo);
  const miniInst = new THREE.InstancedMesh(miniBlockGeo, materials.concreteSlab, 15);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let gx = -2; gx <= 2; gx++) {
    for (let gz = -1; gz <= 1; gz++) {
      dummy.position.set(gx * 0.36, 0.28, gz * 0.42);
      dummy.scale.set(1, 0.8 + ((idx * 37) % 10) * 0.06, 1);
      dummy.updateMatrix();
      miniInst.setMatrixAt(idx++, dummy.matrix);
    }
  }
  miniInst.computeBoundingSphere();
  islandWestClay.add(miniInst);
  projectsGroup.add(islandWestClay);
  projectIslands.push(islandWestClay);

  // Island 3: Novara Towers (3 towers, 17,000 m²)
  const islandNovara = new THREE.Group();
  islandNovara.position.set(-1.3, -1.15, -0.2);
  islandNovara.add(new THREE.Mesh(islandBaseGeo, materials.concreteDark));
  const towerGeo = new THREE.BoxGeometry(0.38, 1.35, 0.38);
  geometries.push(towerGeo);
  [-0.58, 0, 0.58].forEach((tx, tIdx) => {
    const tower = new THREE.Mesh(towerGeo, materials.concreteSlab);
    tower.position.set(tx, 0.72 + (tIdx === 1 ? 0.14 : 0), tIdx === 1 ? -0.15 : 0.12);
    tower.scale.y = tIdx === 1 ? 1.2 : 0.92;
    islandNovara.add(tower);
  });
  projectsGroup.add(islandNovara);
  projectIslands.push(islandNovara);

  // Island 4: Themmar Factory (12,000 m² long-span industrial hall)
  const islandFactory = new THREE.Group();
  islandFactory.position.set(1.5, -1.5, 0.35);
  islandFactory.add(new THREE.Mesh(islandBaseGeo, materials.concreteDark));
  const hallGeo = new THREE.BoxGeometry(1.72, 0.42, 1.05);
  const trussRoofGeo = new THREE.BoxGeometry(1.78, 0.08, 1.12);
  geometries.push(hallGeo, trussRoofGeo);
  const hall = new THREE.Mesh(hallGeo, materials.concreteSlab);
  hall.position.y = 0.3;
  const roof = new THREE.Mesh(trussRoofGeo, materials.crimsonAccent);
  roof.position.y = 0.54;
  islandFactory.add(hall, roof);
  projectsGroup.add(islandFactory);
  projectIslands.push(islandFactory);

  // Connect the 4 project islands with continuous catenary cables
  for (let i = 0; i < projectIslands.length - 1; i++) {
    const p1 = projectIslands[i].position.clone();
    const p2 = projectIslands[i + 1].position.clone();
    const linkCurve = createParabolicDrapeCurve(p1, p2, 0.35, 0.05);
    registerTendon(
      createInteractiveTendon(linkCurve, materials, {
        wireRadius: 0.015,
        helixPitch: 10,
        slackSag: 0.3,
        isMobile,
      }),
      projectsGroup
    );
  }

  // =========================================================================
  // 5. WORK PROCESS: 4 NODES ON ONE TENSIONING CABLE (y = -54)
  // =========================================================================
  const processGroup = new THREE.Group();
  processGroup.position.set(1.9, -54, 0);
  root.add(processGroup);

  const processCurve = createParabolicDrapeCurve(
    new THREE.Vector3(-2.8, 1.2, 0),
    new THREE.Vector3(2.8, -1.2, 0),
    0.5,
    0.15
  );
  registerTendon(
    createInteractiveTendon(processCurve, materials, {
      tubularSegments: 76,
      wireRadius: 0.028,
      helixPitch: 18,
      slackSag: 0.75,
      isMobile,
    }),
    processGroup
  );

  const processNodes: THREE.Mesh[] = [];
  const nodeGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 20);
  nodeGeo.rotateZ(Math.PI / 2);
  geometries.push(nodeGeo);

  [0.12, 0.38, 0.64, 0.88].forEach((tVal) => {
    const pt = processCurve.getPoint(tVal);
    const nodeMat = materials.anchorageIron.clone();
    extraMaterials.push(nodeMat);
    const node = new THREE.Mesh(nodeGeo, nodeMat);
    node.position.copy(pt);
    processGroup.add(node);
    processNodes.push(node);
  });

  // =========================================================================
  // 6. ABOUT: EQUILIBRIUM FRAME (y = -66.5)
  // =========================================================================
  const aboutGroup = new THREE.Group();
  aboutGroup.position.set(2.3, -66.5, 0);
  root.add(aboutGroup);

  const frameRingGeo = new THREE.TorusGeometry(1.45, 0.09, 12, 42);
  const coreOctaGeo = new THREE.OctahedronGeometry(0.58, 0);
  geometries.push(frameRingGeo, coreOctaGeo);
  const frameRing = new THREE.Mesh(frameRingGeo, materials.brushedSteel);
  const coreOcta = new THREE.Mesh(coreOctaGeo, materials.crimsonAccent);
  aboutGroup.add(frameRing, coreOcta);

  const aboutCurve = createParabolicDrapeCurve(
    new THREE.Vector3(-2.1, 0.6, 0),
    new THREE.Vector3(2.1, -0.6, 0),
    0.25,
    0.05
  );
  registerTendon(
    createInteractiveTendon(aboutCurve, materials, {
      wireRadius: 0.02,
      helixPitch: 12,
      slackSag: 0.32,
      isMobile,
    }),
    aboutGroup
  );

  // =========================================================================
  // 7. CONTACT: MASTER CONVERGENCE ANCHORAGE (y = -78)
  // =========================================================================
  const contactAnchorageGroup = new THREE.Group();
  contactAnchorageGroup.position.set(2.1, -78, 0);
  root.add(contactAnchorageGroup);

  const masterAnc = buildAnchorageAssembly(materials, 2.25);
  geometries.push(...masterAnc.geometries);
  masterAnc.group.rotation.y = -0.45;
  masterAnc.group.rotation.x = 0.2;
  contactAnchorageGroup.add(masterAnc.group);

  // Converging feeder tendons into the master anchorage
  [
    new THREE.Vector3(-2.2, 2.4, -1.2),
    new THREE.Vector3(0.4, 2.8, -1.5),
    new THREE.Vector3(2.1, 2.2, -0.9),
  ].forEach((src) => {
    const convCurve = createParabolicDrapeCurve(
      src,
      new THREE.Vector3(0, 0, 0),
      0.22,
      0.04
    );
    registerTendon(
      createInteractiveTendon(convCurve, materials, {
        wireRadius: 0.021,
        helixPitch: 14,
        slackSag: 0.3,
        isMobile,
      }),
      contactAnchorageGroup
    );
  });

  // =========================================================================
  // ATMOSPHERIC BLUEPRINT GRID & GOLDEN-HOUR CONCRETE DUST PARTICLES
  // =========================================================================
  const gridFloor = new THREE.GridHelper(48, 36, 0xef4444, 0x7f1d1d);
  gridFloor.position.set(0, -4.5, -4);
  if (Array.isArray(gridFloor.material)) {
    gridFloor.material.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.36;
    });
  } else {
    gridFloor.material.transparent = true;
    gridFloor.material.opacity = 0.36;
  }
  root.add(gridFloor);

  const particleCount = isMobile ? 140 : 360;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(particleCount * 3);
  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (rand() - 0.5) * 24;
    pPos[i * 3 + 1] = 6 - rand() * 90;
    pPos[i * 3 + 2] = (rand() - 0.5) * 14 - 2;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xfdba74,
    size: isMobile ? 0.055 : 0.045,
    transparent: true,
    opacity: 0.45,
    sizeAttenuation: true,
  });
  geometries.push(pGeo);
  extraMaterials.push(pMat);
  const particles = new THREE.Points(pGeo, pMat);
  root.add(particles);

  return {
    root,
    tendons,
    heroGroup,
    heroTopSlab,
    heroBottomSlab,
    heroDuctsGroup,
    heroColumnsGroup,
    cutawayGroup,
    rcAssembly,
    ptAssembly,
    servicesGroup,
    serviceArtifacts,
    projectsGroup,
    projectIslands,
    processGroup,
    processNodes,
    aboutGroup,
    contactAnchorageGroup,
    particles,
    gridFloor,
    dispose: () => {
      tendons.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      extraMaterials.forEach((m) => m.dispose());
    },
  };
}
