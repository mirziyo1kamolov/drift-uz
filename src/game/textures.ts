import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createAsphaltTextures(isWet: boolean, maxAniso: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [albedoC, aCtx] = createCanvas(size, size);
  const [roughC, rCtx] = createCanvas(size, size);
  const [bumpC, bCtx] = createCanvas(size, size);

  aCtx.fillStyle = isWet ? '#171A20' : '#252930';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = isWet ? '#5A5A5A' : '#CFCFCF';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Aggregate mineral speckle
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 1.8 + 0.5;
    const v = Math.floor((isWet ? 18 : 28) + Math.random() * 34);
    aCtx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    aCtx.fillRect(x, y, r, r);

    const b = Math.floor(100 + Math.random() * 60);
    bCtx.fillStyle = `rgb(${b},${b},${b})`;
    bCtx.fillRect(x, y, r, r);
  }

  // Subtle asphalt cracks
  aCtx.strokeStyle = 'rgba(8,10,12,0.55)';
  aCtx.lineWidth = 1.2;
  for (let c = 0; c < 6; c++) {
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    aCtx.beginPath();
    aCtx.moveTo(cx, cy);
    for (let s = 0; s < 14; s++) {
      cx += (Math.random() - 0.5) * 44;
      cy += (Math.random() - 0.5) * 44;
      aCtx.lineTo(cx, cy);
    }
    aCtx.stroke();
  }

  // Wet puddle patches in roughness map
  if (isWet) {
    for (let p = 0; p < 18; p++) {
      const px = Math.random() * size;
      const py = Math.random() * size;
      const pr = 28 + Math.random() * 80;
      const grad = rCtx.createRadialGradient(px, py, 4, px, py, pr);
      grad.addColorStop(0, 'rgba(18,18,18,0.95)');
      grad.addColorStop(0.65, 'rgba(42,42,42,0.5)');
      grad.addColorStop(1, 'rgba(90,90,90,0)');
      rCtx.fillStyle = grad;
      rCtx.beginPath();
      rCtx.arc(px, py, pr, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(albedoC);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(36, 36);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(36, 36);
  roughnessMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(36, 36);
  bumpMap.anisotropy = maxAniso;

  return { map, roughnessMap, bumpMap };
}

export function createCarbonFiberTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  ctx.fillStyle = '#111418';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      ctx.fillStyle = alt ? '#232830' : '#0E1116';
      ctx.fillRect(x, y, 6, 4);
      ctx.fillStyle = alt ? '#181C22' : '#2C333D';
      ctx.fillRect(x + 2, y + 4, 6, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createUzbekPlateTexture(region: string, text: string): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 112);

  // Plate base white reflective aluminum
  ctx.fillStyle = '#F4F6F8';
  ctx.fillRect(0, 0, 512, 112);

  // Outer black border
  ctx.strokeStyle = '#111418';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 102);

  // Divider after region code
  ctx.beginPath();
  ctx.moveTo(106, 8);
  ctx.lineTo(106, 104);
  ctx.lineWidth = 4;
  ctx.stroke();

  // Region code (e.g., 01, 50, 30)
  const cleanRegion = (region || '01').slice(0, 2).padStart(2, '0');
  ctx.fillStyle = '#101418';
  ctx.font = 'bold 62px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cleanRegion, 57, 60);

  // Main number text (e.g., A 777 AA)
  const cleanText = (text || 'A 777 AA').toUpperCase().slice(0, 9);
  ctx.font = 'bold 66px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cleanText, 276, 60);

  // Right side Uzbekistan flag + UZ
  const fx = 442;
  const fy = 18;
  const fw = 52;
  ctx.fillStyle = '#0099B5';
  ctx.fillRect(fx, fy, fw, 14);
  ctx.fillStyle = '#CE1126';
  ctx.fillRect(fx, fy + 14, fw, 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(fx, fy + 17, fw, 14);
  ctx.fillStyle = '#CE1126';
  ctx.fillRect(fx, fy + 31, fw, 3);
  ctx.fillStyle = '#1EB53A';
  ctx.fillRect(fx, fy + 34, fw, 14);

  ctx.fillStyle = '#007AA3';
  ctx.font = 'bold 26px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('UZ', fx + fw / 2, 84);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createBuildingFacadeTexture(
  style: 'glass-tower' | 'samarkand' | 'namangan',
  maxAniso: number
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 512);
  if (style === 'glass-tower') {
    ctx.fillStyle = '#0F1622';
    ctx.fillRect(0, 0, 256, 512);
    for (let y = 8; y < 512; y += 28) {
      for (let x = 8; x < 256; x += 28) {
        const lit = Math.random() > 0.42;
        if (lit) {
          const warm = Math.random() > 0.55;
          ctx.fillStyle = warm ? `rgba(255, 210, 145, ${0.4 + Math.random() * 0.45})` : `rgba(125, 195, 255, ${0.35 + Math.random() * 0.45})`;
        } else {
          ctx.fillStyle = '#182436';
        }
        ctx.fillRect(x, y, 20, 18);
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 256; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
  } else if (style === 'samarkand') {
    ctx.fillStyle = '#C99C6B';
    ctx.fillRect(0, 0, 256, 512);
    // Tile mosaic border bands
    for (let y = 0; y < 512; y += 128) {
      ctx.fillStyle = '#136B8A';
      ctx.fillRect(0, y, 256, 22);
      ctx.fillStyle = '#1EA5B8';
      for (let x = 8; x < 256; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, y + 11);
        ctx.lineTo(x + 8, y + 3);
        ctx.lineTo(x + 16, y + 11);
        ctx.lineTo(x + 8, y + 19);
        ctx.closePath();
        ctx.fill();
      }
      // Subtle arches
      ctx.strokeStyle = '#0D4E66';
      ctx.lineWidth = 4;
      for (let x = 16; x < 256; x += 64) {
        ctx.fillStyle = '#7A5434';
        ctx.fillRect(x, y + 42, 32, 68);
        ctx.beginPath();
        ctx.arc(x + 16, y + 42, 16, Math.PI, 0);
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = '#D5C5AE';
    ctx.fillRect(0, 0, 256, 512);
    for (let y = 20; y < 512; y += 60) {
      ctx.fillStyle = '#B8A68C';
      ctx.fillRect(0, y - 6, 256, 4);
      for (let x = 18; x < 256; x += 46) {
        ctx.fillStyle = Math.random() > 0.5 ? '#263344' : '#3A4A5E';
        ctx.fillRect(x, y, 28, 34);
        ctx.strokeStyle = '#ECE6DC';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, 28, 34);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createSmokeTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(240,244,248,0.82)');
  grad.addColorStop(0.45, 'rgba(215,222,232,0.42)');
  grad.addColorStop(0.8, 'rgba(180,190,205,0.12)');
  grad.addColorStop(1, 'rgba(180,190,205,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);
  const grad = ctx.createRadialGradient(128, 256, 30, 128, 256, 230);
  grad.addColorStop(0, 'rgba(0,0,0,0.78)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.85, 'rgba(0,0,0,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.translate(128, 256);
  ctx.scale(0.56, 1.0);
  ctx.translate(-128, -256);
  ctx.fillStyle = grad;
  ctx.fillRect(-100, -100, 456, 712);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

export function createShowroomFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#252C38';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brushed studio concrete tiles with crisp seams
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 30 + Math.random() * 24;
    ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createLiveryTexture(
  livery: 'none' | 'stripes' | 'side-fade' | 'drift-uz' | 'two-tone',
  baseColor: string,
  accentColor: string
): THREE.CanvasTexture | null {
  if (livery === 'none') return null;
  const [c, ctx] = createCanvas(512, 512);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = accentColor;

  if (livery === 'stripes') {
    ctx.fillRect(218, 0, 28, 512);
    ctx.fillRect(266, 0, 28, 512);
  } else if (livery === 'side-fade') {
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, baseColor);
    g.addColorStop(0.55, baseColor);
    g.addColorStop(1, accentColor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  } else if (livery === 'two-tone') {
    ctx.fillRect(0, 0, 512, 256);
  } else if (livery === 'drift-uz') {
    ctx.beginPath();
    ctx.moveTo(0, 380);
    ctx.lineTo(512, 140);
    ctx.lineTo(512, 220);
    ctx.lineTo(0, 460);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(256, 280);
    ctx.rotate(-0.42);
    ctx.fillText('DRIFT UZ', 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createTireTreadTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 128);
  ctx.fillStyle = '#15171A';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#090A0C';
  for (let x = 0; x < 256; x += 24) {
    ctx.fillRect(x, 12, 6, 40);
    ctx.fillRect(x + 10, 76, 6, 40);
    ctx.fillRect(x + 2, 56, 18, 4);
    ctx.fillRect(x + 2, 68, 18, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
