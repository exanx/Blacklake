import * as THREE from 'three';

export interface ProceduralTextureSet {
  plasterWall: THREE.CanvasTexture;
  linoleumFloor: THREE.CanvasTexture;
  hydroTile: THREE.CanvasTexture;
  rustedMetal: THREE.CanvasTexture;
  concreteFloor: THREE.CanvasTexture;
  darkWood: THREE.CanvasTexture;
  gravelGround: THREE.CanvasTexture;
  paperSheet: THREE.CanvasTexture;
  staticScreen: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Peeling stained sanatorium plaster wall
  const [plasterC, pCtx] = makeCanvas(256, 256);
  pCtx.fillStyle = '#8b8b8b';
  pCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const v = 90 + Math.floor(Math.random() * 85);
    pCtx.fillStyle = `rgb(${v},${v},${v})`;
    pCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }
  // Dampness streaks from ceiling/floor
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 256;
    const g = pCtx.createLinearGradient(x, 0, x, 256);
    g.addColorStop(0, 'rgba(30,30,30,0.45)');
    g.addColorStop(0.5, 'rgba(50,50,50,0.08)');
    g.addColorStop(1, 'rgba(20,20,20,0.65)');
    pCtx.fillStyle = g;
    pCtx.fillRect(x - 6, 0, 12 + Math.random() * 14, 256);
  }
  // Hairline cracks
  pCtx.strokeStyle = 'rgba(25,25,25,0.55)';
  pCtx.lineWidth = 1;
  for (let c = 0; c < 8; c++) {
    let cx = Math.random() * 256;
    let cy = Math.random() * 256;
    pCtx.beginPath();
    pCtx.moveTo(cx, cy);
    for (let s = 0; s < 10; s++) {
      cx += (Math.random() - 0.5) * 28;
      cy += Math.random() * 20;
      pCtx.lineTo(cx, cy);
    }
    pCtx.stroke();
  }
  const plasterWall = finalizeTexture(plasterC, 2, 1, maxAnisotropy);

  // 2. Scuffed 1980s checkered linoleum floor
  const [linoC, lCtx] = makeCanvas(256, 256);
  const tileSize = 32;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const dark = (x + y) % 2 === 0;
      const base = dark ? 44 : 138;
      const jitter = Math.floor((Math.random() - 0.5) * 14);
      const val = base + jitter;
      lCtx.fillStyle = `rgb(${val},${val},${val})`;
      lCtx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
      lCtx.strokeStyle = 'rgba(18,18,18,0.5)';
      lCtx.strokeRect(x * tileSize, y * tileSize, tileSize, tileSize);
    }
  }
  for (let i = 0; i < 1200; i++) {
    const v = 25 + Math.floor(Math.random() * 55);
    lCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    lCtx.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 6, 1 + Math.random() * 2);
  }
  const linoleumFloor = finalizeTexture(linoC, 6, 6, maxAnisotropy);

  // 3. Grimy Hydrotherapy subway tiles
  const [hydroC, hCtx] = makeCanvas(256, 256);
  hCtx.fillStyle = '#9a9a9a';
  hCtx.fillRect(0, 0, 256, 256);
  const rowH = 32;
  const colW = 64;
  for (let r = 0; r < 8; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let c = -1; c < 5; c++) {
      const shade = 115 + Math.floor(Math.random() * 48);
      hCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      hCtx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 4);
    }
  }
  // Grime overlay
  for (let i = 0; i < 2000; i++) {
    const v = 20 + Math.floor(Math.random() * 40);
    hCtx.fillStyle = `rgba(${v},${v},${v},0.28)`;
    hCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const hydroTile = finalizeTexture(hydroC, 3, 2, maxAnisotropy);

  // 4. Rusted riveted steel
  const [metalC, mCtx] = makeCanvas(256, 256);
  mCtx.fillStyle = '#4a4a4a';
  mCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const v = 30 + Math.floor(Math.random() * 75);
    mCtx.fillStyle = `rgba(${v},${v},${v},0.45)`;
    mCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 2);
  }
  mCtx.strokeStyle = '#202020';
  mCtx.lineWidth = 3;
  mCtx.strokeRect(4, 4, 248, 248);
  for (let p = 20; p <= 236; p += 36) {
    for (const edge of [14, 242]) {
      mCtx.fillStyle = '#7c7c7c';
      mCtx.beginPath();
      mCtx.arc(p, edge, 3.5, 0, Math.PI * 2);
      mCtx.fill();
    }
  }
  const rustedMetal = finalizeTexture(metalC, 2, 2, maxAnisotropy);

  // 5. Wet Concrete Floor
  const [concC, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = '#3c3c3c';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const v = 28 + Math.floor(Math.random() * 64);
    cCtx.fillStyle = `rgb(${v},${v},${v})`;
    cCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const concreteFloor = finalizeTexture(concC, 6, 6, maxAnisotropy);

  // 6. Dark Weathered Wood Planks (Pier & Doors)
  const [woodC, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#474747';
  wCtx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 8; p++) {
    const y = p * 32;
    const base = 52 + Math.floor(Math.random() * 34);
    wCtx.fillStyle = `rgb(${base},${base},${base})`;
    wCtx.fillRect(0, y + 1, 256, 30);
    for (let g = 0; g < 35; g++) {
      const gv = base - 16 + Math.floor(Math.random() * 24);
      wCtx.fillStyle = `rgba(${gv},${gv},${gv},0.55)`;
      wCtx.fillRect(0, y + Math.random() * 30, 256, 1.5);
    }
    wCtx.fillStyle = '#181818';
    wCtx.fillRect(0, y, 256, 2);
  }
  const darkWood = finalizeTexture(woodC, 3, 3, maxAnisotropy);

  // 7. Gravel / Lakeside Dirt
  const [gravC, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#2d2d2d';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const v = 20 + Math.floor(Math.random() * 75);
    gCtx.fillStyle = `rgb(${v},${v},${v})`;
    gCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }
  const gravelGround = finalizeTexture(gravC, 10, 10, maxAnisotropy);

  // 8. Clinical Paper Sheet Prop
  const [paperC, paCtx] = makeCanvas(128, 128);
  paCtx.fillStyle = '#d9d9d9';
  paCtx.fillRect(0, 0, 128, 128);
  paCtx.fillStyle = '#383838';
  for (let y = 18; y < 110; y += 11) {
    paCtx.fillRect(14, y, 60 + Math.random() * 40, 3);
  }
  const paperSheet = finalizeTexture(paperC, 1, 1, maxAnisotropy);

  // 9. Static / Snow Screen
  const [statC, sCtx] = makeCanvas(128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const v = Math.floor(Math.random() * 255);
      sCtx.fillStyle = `rgb(${v},${v},${v})`;
      sCtx.fillRect(x, y, 2, 2);
    }
  }
  const staticScreen = finalizeTexture(statC, 1, 1, maxAnisotropy);

  return {
    plasterWall,
    linoleumFloor,
    hydroTile,
    rustedMetal,
    concreteFloor,
    darkWood,
    gravelGround,
    paperSheet,
    staticScreen,
    dispose: () => {
      plasterWall.dispose();
      linoleumFloor.dispose();
      hydroTile.dispose();
      rustedMetal.dispose();
      concreteFloor.dispose();
      darkWood.dispose();
      gravelGround.dispose();
      paperSheet.dispose();
      staticScreen.dispose();
    },
  };
}

export function createNightVisionWallMark(textLines: string[]): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 42px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const startY = 128 - ((textLines.length - 1) * 52) / 2;
  textLines.forEach((line, idx) => {
    ctx.save();
    ctx.translate(256 + (Math.random() - 0.5) * 6, startY + idx * 52);
    ctx.rotate((Math.random() - 0.5) * 0.04);
    ctx.fillText(line, 0, 0);
    ctx.restore();
  });

  // Scratchy tally marks around border
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    const x = 35 + i * 10;
    ctx.beginPath();
    ctx.moveTo(x, 210);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, 240);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
