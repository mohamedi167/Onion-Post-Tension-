import * as THREE from 'three';

export interface MaterialLibrary {
  concreteSlab: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  concreteCutaway: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshPhysicalMaterial;
  anchorageIron: THREE.MeshStandardMaterial;
  wedgeSteel: THREE.MeshPhysicalMaterial;
  galvanizedDuct: THREE.MeshStandardMaterial;
  crimsonAccent: THREE.MeshStandardMaterial;
  tensionOrange: THREE.MeshStandardMaterial;
  blueprintWire: THREE.LineBasicMaterial;
  rebarSteel: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createConcreteTexture(
  baseHex: string,
  speckleLight: string,
  speckleDark: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    // Subtle aggregate grain (deterministic pseudo-random)
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 2400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.5 + rand() * 1.4;
      ctx.fillStyle = rand() > 0.5 ? speckleLight : speckleDark;
      ctx.globalAlpha = 0.08 + rand() * 0.14;
      ctx.fillRect(x, y, r, r);
    }

    // Formwork panel seam lines
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = speckleDark;
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
    ctx.beginPath();
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createBrushedMetalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#9aa5b4';
    ctx.fillRect(0, 0, size, size);

    let seed = 7713;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let y = 0; y < size; y += 1) {
      const alpha = 0.04 + rand() * 0.12;
      ctx.fillStyle = rand() > 0.5 ? '#ffffff' : '#334155';
      ctx.globalAlpha = alpha;
      ctx.fillRect(0, y, size, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createMaterialLibrary(renderer: THREE.WebGLRenderer): MaterialLibrary {
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const concreteTex = createConcreteTexture('#58555c', '#827c7a', '#262127', maxAnisotropy);
  const concreteDarkTex = createConcreteTexture('#322c34', '#52494d', '#181318', maxAnisotropy);
  const brushedRoughTex = createBrushedMetalTexture(maxAnisotropy);

  const concreteSlab = new THREE.MeshStandardMaterial({
    color: 0x908884,
    map: concreteTex,
    roughness: 0.84,
    metalness: 0.07,
  });

  const concreteDark = new THREE.MeshStandardMaterial({
    color: 0x52484d,
    map: concreteDarkTex,
    roughness: 0.88,
    metalness: 0.09,
  });

  const concreteCutaway = new THREE.MeshStandardMaterial({
    color: 0x766d6b,
    map: concreteTex,
    roughness: 0.8,
    metalness: 0.09,
    transparent: true,
    opacity: 0.92,
  });

  const brushedSteel = new THREE.MeshPhysicalMaterial({
    color: 0xe7dcd2,
    roughness: 0.22,
    roughnessMap: brushedRoughTex,
    metalness: 0.95,
    anisotropy: 0.82,
    anisotropyRotation: Math.PI / 4,
    clearcoat: 0.18,
    clearcoatRoughness: 0.22,
  });

  const anchorageIron = new THREE.MeshStandardMaterial({
    color: 0x332b30,
    roughness: 0.54,
    metalness: 0.78,
  });

  const wedgeSteel = new THREE.MeshPhysicalMaterial({
    color: 0xf4ece4,
    roughness: 0.16,
    metalness: 0.96,
    anisotropy: 0.6,
  });

  const galvanizedDuct = new THREE.MeshStandardMaterial({
    color: 0x857c7a,
    roughness: 0.4,
    metalness: 0.76,
  });

  const crimsonAccent = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.38,
    metalness: 0.25,
    emissive: 0x991b1b,
    emissiveIntensity: 0.95,
  });

  const tensionOrange = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.26,
    metalness: 0.35,
    emissive: 0xea580c,
    emissiveIntensity: 0.75,
  });

  const blueprintWire = new THREE.LineBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.44,
  });

  const rebarSteel = new THREE.MeshStandardMaterial({
    color: 0x625a5d,
    roughness: 0.6,
    metalness: 0.82,
  });

  return {
    concreteSlab,
    concreteDark,
    concreteCutaway,
    brushedSteel,
    anchorageIron,
    wedgeSteel,
    galvanizedDuct,
    crimsonAccent,
    tensionOrange,
    blueprintWire,
    rebarSteel,
    dispose: () => {
      concreteTex.dispose();
      concreteDarkTex.dispose();
      brushedRoughTex.dispose();
      concreteSlab.dispose();
      concreteDark.dispose();
      concreteCutaway.dispose();
      brushedSteel.dispose();
      anchorageIron.dispose();
      wedgeSteel.dispose();
      galvanizedDuct.dispose();
      crimsonAccent.dispose();
      tensionOrange.dispose();
      blueprintWire.dispose();
      rebarSteel.dispose();
    },
  };
}
