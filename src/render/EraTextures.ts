import * as THREE from 'three';

function makePixelTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

function makeSmoothTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  draw(ctx, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

export interface EraTextureSet {
  pcbTraceA: THREE.CanvasTexture;
  pcbTraceB: THREE.CanvasTexture;
  pcbFloor: THREE.CanvasTexture;
  polyPanel: THREE.CanvasTexture;
  corridorDeck: THREE.CanvasTexture;
}

let cached: EraTextureSet | null = null;

export function getEraTextures(): EraTextureSet {
  if (cached) return cached;

  // Ch II (1987 Macro-Microchip): Crisp etched copper/gold Trace A silicon block
  const pcbTraceA = makePixelTexture(32, 32, (ctx) => {
    ctx.fillStyle = '#113038';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#ffd24c'; // Crisp gold copper top trace rail
    ctx.fillRect(0, 0, 32, 3);
    ctx.fillStyle = '#1d4c56';
    ctx.fillRect(2, 4, 28, 25);
    ctx.fillStyle = '#0a1e24';
    ctx.fillRect(0, 29, 32, 3);
    // Clean microchip internal pin lines
    ctx.fillStyle = '#38c8b8';
    ctx.fillRect(6, 14, 20, 3);
    ctx.fillStyle = '#ffd24c';
    ctx.fillRect(5, 8, 3, 3);
    ctx.fillRect(24, 8, 3, 3);
    ctx.fillRect(5, 22, 3, 3);
    ctx.fillRect(24, 22, 3, 3);
  });

  // Ch II Parallel Trace B block (calm violet-plum silicon trace so Trace A vs B reads cleanly!)
  const pcbTraceB = makePixelTexture(32, 32, (ctx) => {
    ctx.fillStyle = '#2d1c58';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#d48cff';
    ctx.fillRect(0, 0, 32, 3);
    ctx.fillStyle = '#442a7c';
    ctx.fillRect(2, 4, 28, 25);
    ctx.fillStyle = '#1b1038';
    ctx.fillRect(0, 29, 32, 3);
    ctx.fillStyle = '#b488ff';
    ctx.fillRect(8, 14, 16, 3);
  });

  // Ch II Clean Emerald-Indigo Silicon Wafer Floor (calm, readable!)
  const pcbFloor = makePixelTexture(
    64,
    64,
    (ctx) => {
      ctx.fillStyle = '#0b1e24';
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = '#122e36';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillRect(32, 32, 32, 32);
      // Subtle etched gold bus trace lines
      ctx.fillStyle = '#1e4a44';
      ctx.fillRect(0, 15, 64, 2);
      ctx.fillRect(31, 0, 2, 64);
      ctx.fillStyle = '#4a4224';
      ctx.fillRect(29, 13, 6, 6);
    },
    180,
    5
  );

  // Ch III (1998 3dfx / Half-Life era): Crisp hardware-filtered metallic slate panel with subtle beveled depth
  const polyPanel = makeSmoothTexture(128, 128, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#2a2658');
    grad.addColorStop(0.5, '#1e1b44');
    grad.addColorStop(1, '#141230');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Subtle machined plate inset + rivets
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(0, 0, 128, 6);
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 14, 108, 100);

    ctx.fillStyle = '#14112c';
    ctx.fillRect(22, 28, 84, 72);
    ctx.strokeStyle = 'rgba(72, 160, 210, 0.45)';
    ctx.strokeRect(22, 28, 84, 72);

    // Center telemetry slit
    ctx.fillStyle = '#3898c8';
    ctx.fillRect(42, 60, 44, 6);
    ctx.fillStyle = '#70e8ff';
    ctx.fillRect(16, 20, 4, 4);
    ctx.fillRect(108, 20, 4, 4);
    ctx.fillRect(16, 104, 4, 4);
    ctx.fillRect(108, 104, 4, 4);
  });

  // Ch III Clean 3-Lane 1998 Hardware-Filtered Vector Speedway Deck
  const corridorDeck = makeSmoothTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#0d1024';
      ctx.fillRect(0, 0, 256, 256);
      // Crisp lane borders
      ctx.fillStyle = '#2294b8';
      ctx.fillRect(0, 6, 256, 5);
      ctx.fillRect(0, 84, 256, 3);
      ctx.fillRect(0, 168, 256, 3);
      ctx.fillRect(0, 245, 256, 5);
      // Subtle floor seam lines
      ctx.fillStyle = '#181e3e';
      ctx.fillRect(0, 0, 5, 256);
      ctx.fillRect(128, 0, 4, 256);
      // Sleek speedway chevrons
      ctx.fillStyle = '#2d3268';
      for (const cy of [46, 126, 206]) {
        ctx.beginPath();
        ctx.moveTo(56, cy - 12);
        ctx.lineTo(84, cy);
        ctx.lineTo(56, cy + 12);
        ctx.lineTo(66, cy);
        ctx.closePath();
        ctx.fill();
      }
    },
    140,
    1
  );

  cached = { pcbTraceA, pcbTraceB, pcbFloor, polyPanel, corridorDeck };
  return cached;
}
