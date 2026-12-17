import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createMaterialLibrary } from '../three/materials';
import { buildAllSections } from '../three/sectionsBuilder';

export type CutawayMode = 'compare' | 'rc' | 'pt';

export interface TensionSceneState {
  scrollProgress: number;
  cutawayMode: CutawayMode;
  activeProjectIndex: number | null;
  activeProcessStep: number;
  isRtl: boolean;
  reducedMotion: boolean;
  manualTensionBoost: number;
}

interface TensionCanvasProps {
  sceneStateRef: React.MutableRefObject<TensionSceneState>;
  onWebGLUnsupported?: () => void;
}

const _mouse = new THREE.Vector2(-99, -99);
const _raycaster = new THREE.Raycaster();
_raycaster.layers.set(1);

export function TensionCanvas({
  sceneStateRef,
  onWebGLUnsupported,
}: TensionCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL probe
    let isSoftwareGl = false;
    let hasWebGL = true;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) {
        hasWebGL = false;
      } else {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      }
    } catch {
      hasWebGL = false;
    }

    if (!hasWebGL) {
      setWebglFailed(true);
      onWebGLUnsupported?.();
      return;
    }

    const isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isMobile,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      onWebGLUnsupported?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2)
    );
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    // 2. Scene, Camera, Fog & Studio Environment (Golden Hour Dusk)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f0a10);
    scene.fog = new THREE.FogExp2(0x130b11, 0.025);

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(isMobile ? 48 : 40, aspect, 0.2, 120);
    camera.position.set(0, 1.4, isMobile ? 12.5 : 9.8);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3. Golden Hour Sunset Lighting Rig (Low amber sun + twilight indigo fill + copper rim)
    const hemiLight = new THREE.HemisphereLight(0x7e74b5, 0x4b1d12, 0.82);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffb469, 2.65);
    keyLight.position.set(10, 4.8, 7);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = isMobile ? 512 : 1024;
    keyLight.shadow.mapSize.height = isMobile ? 512 : 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 34;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf59e0b, 1.85);
    rimLight.position.set(-9, 3.2, -7);
    scene.add(rimLight);

    const tensionPointLight = new THREE.PointLight(0xf97316, 2.3, 26, 1.45);
    tensionPointLight.position.set(2.2, 1, 3.5);
    scene.add(tensionPointLight);

    // 4. Build Materials & Section Geometries
    const materials = createMaterialLibrary(renderer);
    const handles = buildAllSections(materials, isMobile);
    scene.add(handles.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 5. Interaction State (Mouse, Device Tilt, Raycasting)
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const tilt = { x: 0, y: 0 };
    let lastRaycastTime = 0;
    let hoveredHitMesh: THREE.Object3D | null = null;

    const hitMeshes = handles.tendons.map((t) => t.hitMesh);

    const onPointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointer.targetX = (e.clientX / w) * 2 - 1;
      pointer.targetY = -(e.clientY / h) * 2 + 1;
      _mouse.set(pointer.targetX, pointer.targetY);

      const now = performance.now();
      if (now - lastRaycastTime > 45) {
        lastRaycastTime = now;
        _raycaster.setFromCamera(_mouse, camera);
        const hits = _raycaster.intersectObjects(hitMeshes, false);
        hoveredHitMesh = hits.length > 0 ? hits[0].object : null;

        handles.tendons.forEach((tendon) => {
          const isHit = tendon.hitMesh === hoveredHitMesh;
          tendon.targetHover = isHit ? 1 : 0;
          if (isHit && tendon.shaderUniforms.uPulsePos.value > 1.05) {
            tendon.shaderUniforms.uPulsePos.value = -0.15;
          }
        });
      }
    };

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        tilt.x = THREE.MathUtils.clamp(e.gamma / 45, -0.5, 0.5);
        tilt.y = THREE.MathUtils.clamp((e.beta - 35) / 45, -0.5, 0.5);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const mob = w < 768;
      camera.fov = mob ? 48 : 40;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // 6. Animation Loop with smooth exponential damping & Software WebGL pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let assembleProgress = 0;
    let currentCamY = 1.4;
    let currentLateralBias = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const state = sceneStateRef.current;
      const motionScale = state.reducedMotion ? 0 : 1;
      elapsed += dt * motionScale;

      // Load-in assembly of the exploded hero slab
      assembleProgress = state.reducedMotion
        ? 1
        : THREE.MathUtils.damp(assembleProgress, 1, 2.1, dt);

      // Smooth pointer + device tilt parallax
      pointer.x = THREE.MathUtils.damp(pointer.x, (pointer.targetX + tilt.x) * motionScale, 5, dt);
      pointer.y = THREE.MathUtils.damp(pointer.y, (pointer.targetY + tilt.y) * motionScale, 5, dt);

      // Scroll-driven camera vertical journey (Hero y=0 -> Contact y=-78)
      const targetCamY = THREE.MathUtils.lerp(0.6, -77.6, state.scrollProgress);
      currentCamY = THREE.MathUtils.damp(currentCamY, targetCamY, 6, dt);

      const mob = window.innerWidth < 768;
      // Lateral framing: place 3D focal masses opposite text column on desktop, centered subtly behind scrim on mobile
      const desiredLateralBias = mob ? 0 : state.isRtl ? -4.3 : 0;
      currentLateralBias = THREE.MathUtils.damp(currentLateralBias, desiredLateralBias, 5, dt);

      camera.position.x = pointer.x * 0.55 + (mob ? 0 : state.isRtl ? -0.35 : 0.35);
      camera.position.y = currentCamY + 0.8 + pointer.y * 0.32;
      camera.position.z = mob ? 12.6 : 9.8;
      camera.lookAt(
        camera.position.x * 0.35 + (mob ? 0 : state.isRtl ? -1.1 : 1.1),
        currentCamY - 0.15,
        0
      );

      // Move key/point lights with camera vertically
      keyLight.position.y = currentCamY + 9;
      tensionPointLight.position.y = currentCamY + 1;
      tensionPointLight.position.x = mob ? 0 : state.isRtl ? -2.4 : 2.4;

      // Apply lateral bias to section groups so LTR/RTL never collide with text
      const sectionShiftX = mob ? -2.1 : currentLateralBias;
      handles.heroGroup.position.x = (mob ? 0 : 2.3) + (state.isRtl && !mob ? -4.6 : 0);
      handles.cutawayGroup.position.x = (mob ? 0 : 2.1) + (state.isRtl && !mob ? -4.2 : 0);
      handles.servicesGroup.position.x = (mob ? 0 : 2.2) + (state.isRtl && !mob ? -4.4 : 0);
      handles.projectsGroup.position.x = (mob ? 0 : 2.2) + (state.isRtl && !mob ? -4.4 : 0);
      handles.processGroup.position.x = (mob ? 0 : 1.9) + (state.isRtl && !mob ? -3.8 : 0);
      handles.aboutGroup.position.x = (mob ? 0 : 2.3) + (state.isRtl && !mob ? -4.6 : 0);
      handles.contactAnchorageGroup.position.x = (mob ? 0 : 2.1) + (state.isRtl && !mob ? -4.2 : 0);
      void sectionShiftX;

      // Scroll-driven tension & camber
      const globalTension = THREE.MathUtils.clamp(
        state.scrollProgress * 1.35 + state.manualTensionBoost * 0.4,
        0.12,
        1.0
      );
      const camberLift = THREE.MathUtils.smoothstep(globalTension, 0.15, 0.85) * 0.24;

      // Hero Exploded Slab animation + camber lift + gentle zero-g drift
      const explodeGap = (1 - assembleProgress) * 1.5;
      handles.heroTopSlab.position.y = 0.26 + explodeGap + camberLift;
      handles.heroBottomSlab.position.y = -0.35 - explodeGap * 0.7 + camberLift * 0.5;
      handles.heroDuctsGroup.position.y = camberLift * 0.85;
      handles.heroColumnsGroup.position.y = -explodeGap * 0.45;
      handles.heroGroup.rotation.y = -0.34 + pointer.x * 0.14 + Math.sin(elapsed * 0.45) * 0.05;
      handles.heroGroup.rotation.x = 0.18 - pointer.y * 0.08;

      // Cutaway mode interpolation (Compare / RC / PT)
      const rcTargetScale = state.cutawayMode === 'pt' ? 0.001 : 1;
      const ptTargetScale = state.cutawayMode === 'rc' ? 0.001 : 1;
      const rcTargetX = state.cutawayMode === 'rc' ? 0 : -2.05;
      const ptTargetX = state.cutawayMode === 'pt' ? 0 : 2.05;

      handles.rcAssembly.scale.setScalar(
        THREE.MathUtils.damp(handles.rcAssembly.scale.x, rcTargetScale, 8, dt)
      );
      handles.rcAssembly.position.x = THREE.MathUtils.damp(
        handles.rcAssembly.position.x,
        rcTargetX,
        8,
        dt
      );
      handles.ptAssembly.scale.setScalar(
        THREE.MathUtils.damp(handles.ptAssembly.scale.x, ptTargetScale, 8, dt)
      );
      handles.ptAssembly.position.x = THREE.MathUtils.damp(
        handles.ptAssembly.position.x,
        ptTargetX,
        8,
        dt
      );
      handles.cutawayGroup.rotation.y = -0.25 + pointer.x * 0.12;
      handles.cutawayGroup.rotation.x = 0.24 - pointer.y * 0.07;

      // Floating Services artifacts drift
      handles.serviceArtifacts.forEach((art, idx) => {
        art.rotation.y = elapsed * (0.22 + idx * 0.08) + pointer.x * 0.2;
        art.position.y += Math.sin(elapsed * 1.1 + idx * 1.7) * 0.0012 * motionScale;
      });

      // Selected Projects Islands highlight & gentle rotation
      handles.projectIslands.forEach((island, idx) => {
        const isActive = state.activeProjectIndex === idx;
        const targetS = isActive ? 1.16 : 0.96;
        const s = THREE.MathUtils.damp(island.scale.x, targetS, 7, dt);
        island.scale.setScalar(s);
        island.rotation.y = Math.sin(elapsed * 0.35 + idx) * 0.15 + (isActive ? 0.35 : 0);
      });

      // Work Process 4-node progressive tension glow
      handles.processNodes.forEach((node, idx) => {
        const mat = node.material as THREE.MeshStandardMaterial;
        const isLit = idx <= state.activeProcessStep;
        const targetEmissive = isLit ? 0.75 : 0.05;
        mat.emissive.setHex(isLit ? 0xf97316 : 0x000000);
        mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, targetEmissive, 6, dt);
        const targetScale = isLit ? 1.22 : 0.92;
        node.scale.setScalar(THREE.MathUtils.damp(node.scale.x, targetScale, 6, dt));
      });
      handles.processGroup.rotation.y = pointer.x * 0.14;

      // About equilibrium frame
      handles.aboutGroup.rotation.y = elapsed * 0.24 + pointer.x * 0.2;
      handles.aboutGroup.rotation.x = Math.sin(elapsed * 0.3) * 0.12;

      // Contact master anchorage
      handles.contactAnchorageGroup.rotation.y = -0.35 + pointer.x * 0.18;
      handles.contactAnchorageGroup.rotation.x = 0.15 - pointer.y * 0.1;

      // Subtle atmospheric particles drift
      handles.particles.rotation.y = elapsed * 0.025;
      handles.gridFloor.position.y = currentCamY - 5.2;

      // Update every 7-wire tendon shader (tension, hover vibration, pulse wave)
      for (let i = 0; i < handles.tendons.length; i++) {
        const tendon = handles.tendons[i];
        tendon.shaderUniforms.uTime.value = elapsed;
        tendon.shaderUniforms.uTension.value = THREE.MathUtils.damp(
          tendon.shaderUniforms.uTension.value,
          globalTension,
          5,
          dt
        );
        tendon.shaderUniforms.uHover.value = THREE.MathUtils.damp(
          tendon.shaderUniforms.uHover.value,
          tendon.targetHover,
          10,
          dt
        );

        tendon.pulseTimer += dt * (tendon.targetHover > 0.5 ? 1.8 : 0.42) * (state.reducedMotion ? 0 : 1);
        if (tendon.pulseTimer > 1.35) {
          tendon.pulseTimer = -0.25;
        }
        tendon.shaderUniforms.uPulsePos.value = tendon.pulseTimer;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      handles.dispose();
      materials.dispose();
      envTex.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [sceneStateRef, onWebGLUnsupported]);

  return (
    <>
      <div
        ref={mountRef}
        className="fixed inset-0 z-0 pointer-events-none"
        aria-hidden="true"
      />
      {(webglFailed || contextLost) && (
        <div
          className="fixed inset-0 z-0 pointer-events-none blueprint-grid"
          aria-hidden="true"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-[#0D0A0F] via-[#1C1116]/85 to-[#0D0A0F]" />
          <svg
            className="w-full h-full opacity-45"
            viewBox="0 0 1440 900"
            preserveAspectRatio="none"
          >
            <defs>
              <filter id="red-line-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path
              d="M 0 180 Q 720 420 1440 180"
              fill="none"
              stroke="#EF4444"
              strokeWidth="2.2"
              filter="url(#red-line-glow)"
            />
            <path
              d="M 0 540 Q 720 760 1440 540"
              fill="none"
              stroke="#DC2626"
              strokeWidth="1.6"
              filter="url(#red-line-glow)"
            />
          </svg>
        </div>
      )}
    </>
  );
}
