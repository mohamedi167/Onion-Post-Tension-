import * as THREE from 'three';
import { MaterialLibrary } from './materials';

export interface InteractiveTendon {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  shaderUniforms: {
    uTime: { value: number };
    uTension: { value: number };
    uHover: { value: number };
    uPulsePos: { value: number };
    uSlackSag: { value: number };
  };
  targetHover: number;
  pulseTimer: number;
  baseMaterial: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

/**
 * Generates a true 7-wire helical twisted steel strand geometry along a 3D CatmullRomCurve3:
 * 1 central king wire + 6 helical outer wires twisted along the arc length.
 */
export function buildSevenWireStrandGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  options?: {
    tubularSegments?: number;
    wireRadius?: number;
    helixPitch?: number;
    radialSegments?: number;
    includeSingleCoreFallback?: boolean;
  }
): THREE.BufferGeometry {
  const tubularSegments = options?.tubularSegments ?? 72;
  const wireRadius = options?.wireRadius ?? 0.022;
  const helixTurns = options?.helixPitch ?? 14;
  const radialSegments = options?.radialSegments ?? 5;

  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const points = curve.getPoints(tubularSegments);

  // Build 7 strands (index 0 = center king wire, 1..6 = helical outer wires)
  const strandCount = options?.includeSingleCoreFallback ? 1 : 7;
  const ringOffset = wireRadius * 1.95;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  let vertexOffset = 0;

  for (let s = 0; s < strandCount; s++) {
    const baseAngle = s === 0 ? 0 : ((s - 1) / 6) * Math.PI * 2;
    const offsetDist = s === 0 ? 0 : ringOffset;
    const rWire = s === 0 ? wireRadius * 1.06 : wireRadius;

    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      p.copy(points[i]);
      n.copy(frames.normals[i]);
      b.copy(frames.binormals[i]);

      const twist = baseAngle + t * Math.PI * 2 * helixTurns;
      const cosT = Math.cos(twist);
      const sinT = Math.sin(twist);

      center
        .copy(p)
        .addScaledVector(n, cosT * offsetDist)
        .addScaledVector(b, sinT * offsetDist);

      for (let j = 0; j <= radialSegments; j++) {
        const vAngle = (j / radialSegments) * Math.PI * 2;
        const sinV = Math.sin(vAngle);
        const cosV = Math.cos(vAngle);

        normal
          .set(0, 0, 0)
          .addScaledVector(n, cosV)
          .addScaledVector(b, sinV)
          .normalize();

        vertex.copy(center).addScaledVector(normal, rWire);

        positions.push(vertex.x, vertex.y, vertex.z);
        normals.push(normal.x, normal.y, normal.z);
        uvs.push(t, j / radialSegments);
      }
    }

    const rowStride = radialSegments + 1;
    for (let i = 0; i < tubularSegments; i++) {
      for (let j = 0; j < radialSegments; j++) {
        const a = vertexOffset + i * rowStride + j;
        const c = vertexOffset + (i + 1) * rowStride + j;
        const d = vertexOffset + (i + 1) * rowStride + (j + 1);
        const bIdx = vertexOffset + i * rowStride + (j + 1);

        indices.push(a, c, bIdx);
        indices.push(c, d, bIdx);
      }
    }

    vertexOffset += (tubularSegments + 1) * rowStride;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Creates a custom PBR material for 7-wire tendons that supports:
 * - Scroll-driven slack-to-taut parabolic stressing (uTension)
 * - Hover standing-wave vibration (uHover)
 * - Traveling orange glowing tension pulse (uPulsePos)
 */
export function createTendonMaterial(
  baseMaterial: THREE.MeshPhysicalMaterial,
  slackSag = 0.65
): {
  material: THREE.MeshPhysicalMaterial;
  uniforms: InteractiveTendon['shaderUniforms'];
} {
  const mat = baseMaterial.clone();
  const uniforms: InteractiveTendon['shaderUniforms'] = {
    uTime: { value: 0 },
    uTension: { value: 0 },
    uHover: { value: 0 },
    uPulsePos: { value: -0.3 },
    uSlackSag: { value: slackSag },
  };

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uTension = uniforms.uTension;
    shader.uniforms.uHover = uniforms.uHover;
    shader.uniforms.uPulsePos = uniforms.uPulsePos;
    shader.uniforms.uSlackSag = uniforms.uSlackSag;

    shader.vertexShader =
      `
      uniform float uTime;
      uniform float uTension;
      uniform float uHover;
      uniform float uSlackSag;
      varying float vStrandT;
      ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vStrandT = uv.x;
      float archProfile = sin(clamp(uv.x, 0.0, 1.0) * 3.14159265);
      // When untensioned (uTension = 0), tendon droops softly; as scroll stresses it, it pulls taut
      float slackDrop = (1.0 - clamp(uTension, 0.0, 1.0)) * uSlackSag * archProfile;
      transformed.y -= slackDrop;
      // Hover vibration: crisp standing-wave oscillation
      float vibe = sin(uv.x * 18.84955 + uTime * 38.0) * sin(uv.x * 3.14159265);
      transformed.y += vibe * uHover * 0.085;
      transformed.z += cos(uv.x * 15.70796 + uTime * 42.0) * sin(uv.x * 3.14159265) * uHover * 0.045;
      `
    );

    shader.fragmentShader =
      `
      uniform float uTime;
      uniform float uTension;
      uniform float uHover;
      uniform float uPulsePos;
      varying float vStrandT;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      float pulseDist = abs(vStrandT - uPulsePos);
      float pulseGlow = exp(-pulseDist * pulseDist * 85.0) * (0.5 + uHover * 1.45 + uTension * 0.38);
      float subtleTensionGlow = uTension * 0.18 + uHover * 0.3;
      vec3 crimsonGlow = vec3(0.86, 0.14, 0.14);
      vec3 orangePulse = vec3(0.98, 0.45, 0.086);
      totalEmissiveRadiance += crimsonGlow * (0.12 + subtleTensionGlow) + orangePulse * pulseGlow;
      `
    );
  };

  mat.customProgramCacheKey = () => `onion_tendon_shader_${slackSag.toFixed(2)}`;
  return { material: mat, uniforms };
}

/**
 * Creates a complete InteractiveTendon group with:
 * - 7-wire twisted strand mesh
 * - Invisible raycast hit tube (layer 1) for responsive pointer hover
 */
export function createInteractiveTendon(
  curve: THREE.Curve<THREE.Vector3>,
  materials: MaterialLibrary,
  options?: {
    tubularSegments?: number;
    wireRadius?: number;
    helixPitch?: number;
    slackSag?: number;
    hitRadius?: number;
    isMobile?: boolean;
  }
): InteractiveTendon {
  const group = new THREE.Group();
  const strandGeo = buildSevenWireStrandGeometry(curve, {
    tubularSegments: options?.isMobile ? 44 : (options?.tubularSegments ?? 72),
    wireRadius: options?.wireRadius ?? 0.022,
    helixPitch: options?.helixPitch ?? 14,
    radialSegments: options?.isMobile ? 4 : 5,
    includeSingleCoreFallback: false,
  });

  const { material, uniforms } = createTendonMaterial(
    materials.brushedSteel,
    options?.slackSag ?? 0.55
  );

  const strandMesh = new THREE.Mesh(strandGeo, material);
  strandMesh.castShadow = true;
  strandMesh.receiveShadow = true;
  group.add(strandMesh);

  // Invisible wider proxy hit-tube on layer 1 for effortless hover detection
  const hitGeo = new THREE.TubeGeometry(
    curve,
    24,
    options?.hitRadius ?? 0.24,
    6,
    false
  );
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.layers.set(1);
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    shaderUniforms: uniforms,
    targetHover: 0,
    pulseTimer: Math.random() * 2,
    baseMaterial: material,
    dispose: () => {
      strandGeo.dispose();
      material.dispose();
      hitGeo.dispose();
      hitMat.dispose();
    },
  };
}

/**
 * Builds a multi-part Post-Tensioning Anchorage with:
 * - Bearing plate
 * - Cast-iron ribbed trumpet cone
 * - Anchor head block
 * - 3-piece split conical wedges gripping protruding strand tail
 * - Galvanized duct collar
 */
export function buildAnchorageAssembly(
  materials: MaterialLibrary,
  scale = 1
): { group: THREE.Group; geometries: THREE.BufferGeometry[] } {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];

  // 1. Bearing plate
  const plateGeo = new THREE.BoxGeometry(0.46 * scale, 0.34 * scale, 0.06 * scale);
  geometries.push(plateGeo);
  const plate = new THREE.Mesh(plateGeo, materials.anchorageIron);
  plate.castShadow = true;
  plate.receiveShadow = true;
  group.add(plate);

  // 2. Ribbed trumpet cone behind bearing plate
  const trumpetGeo = new THREE.CylinderGeometry(
    0.11 * scale,
    0.17 * scale,
    0.34 * scale,
    12
  );
  trumpetGeo.rotateX(Math.PI / 2);
  geometries.push(trumpetGeo);
  const trumpet = new THREE.Mesh(trumpetGeo, materials.anchorageIron);
  trumpet.position.z = -0.19 * scale;
  group.add(trumpet);

  // 3. Galvanized duct sleeve
  const ductGeo = new THREE.CylinderGeometry(
    0.095 * scale,
    0.095 * scale,
    0.32 * scale,
    12
  );
  ductGeo.rotateX(Math.PI / 2);
  geometries.push(ductGeo);
  const duct = new THREE.Mesh(ductGeo, materials.galvanizedDuct);
  duct.position.z = -0.45 * scale;
  group.add(duct);

  // 4. Precision anchor head block
  const headGeo = new THREE.CylinderGeometry(
    0.125 * scale,
    0.135 * scale,
    0.11 * scale,
    16
  );
  headGeo.rotateX(Math.PI / 2);
  geometries.push(headGeo);
  const head = new THREE.Mesh(headGeo, materials.brushedSteel);
  head.position.z = 0.08 * scale;
  head.castShadow = true;
  group.add(head);

  // 5. Three-piece split conical wedges
  const wedgeGeo = new THREE.CylinderGeometry(
    0.032 * scale,
    0.055 * scale,
    0.09 * scale,
    6,
    1,
    false,
    0,
    Math.PI * 0.62
  );
  wedgeGeo.rotateX(Math.PI / 2);
  geometries.push(wedgeGeo);

  for (let w = 0; w < 3; w++) {
    const wedge = new THREE.Mesh(wedgeGeo, materials.wedgeSteel);
    wedge.position.z = 0.14 * scale;
    wedge.rotation.z = (w * Math.PI * 2) / 3;
    group.add(wedge);
  }

  // 6. Warm orange tension collar ring
  const ringGeo = new THREE.TorusGeometry(0.13 * scale, 0.014 * scale, 8, 24);
  geometries.push(ringGeo);
  const ring = new THREE.Mesh(ringGeo, materials.tensionOrange);
  ring.position.z = 0.032 * scale;
  group.add(ring);

  return { group, geometries };
}

/**
 * Computes a realistic parabolic drape curve between two endpoints:
 * high over supports (ends), low at mid-span, with subtle reverse curvature near supports.
 */
export function createParabolicDrapeCurve(
  start: THREE.Vector3,
  end: THREE.Vector3,
  sagDepth: number,
  endHighOffset = 0.18
): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const pos = new THREE.Vector3().lerpVectors(start, end, t);
    // True parabolic PT tendon profile: high at supports (t=0,1), low at midspan (t=0.5)
    // y(t) = 4 * t * (1 - t) * (-sag) + endHighOffset * (1 - 4 * t * (1 - t))
    const midFactor = 4 * t * (1 - t);
    const inflection = Math.sin(t * Math.PI);
    pos.y += endHighOffset * (1 - midFactor) - sagDepth * inflection * midFactor;
    pts.push(pos);
  }
  return new THREE.CatmullRomCurve3(pts);
}
