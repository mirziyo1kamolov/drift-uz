import * as THREE from 'three';
import type { CarTuningConfig, HeadlightStyle, TaillightStyle, TimeOfDayId, WeatherId } from './multiplayerTypes';
import type { VehicleSpec } from './vehicles';

function mkCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/**
 * Generates an equirectangular sky dome texture with horizon glow, sun/moon disk,
 * clouds, and studio-grade color bands so clearcoat car paint reflects realistic scenery.
 */
export function createSkyEquirectTexture(timeOfDay: TimeOfDayId, weather: WeatherId): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(1024, 512);
  const isRain = weather === 'rain';

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (timeOfDay === 'day') {
    grad.addColorStop(0.0, isRain ? '#2B3A4D' : '#1E5CA8');
    grad.addColorStop(0.32, isRain ? '#536478' : '#5EA0E2');
    grad.addColorStop(0.49, isRain ? '#78889A' : '#C9E1F7');
    grad.addColorStop(0.51, isRain ? '#424A54' : '#6A717A');
    grad.addColorStop(1.0, '#1B1F26');
  } else if (timeOfDay === 'sunrise') {
    grad.addColorStop(0.0, '#1D2C56');
    grad.addColorStop(0.28, '#4F5A88');
    grad.addColorStop(0.45, '#E48D5C');
    grad.addColorStop(0.50, '#FFD49B');
    grad.addColorStop(0.52, '#3D3642');
    grad.addColorStop(1.0, '#14171D');
  } else if (timeOfDay === 'sunset') {
    grad.addColorStop(0.0, '#0E1938');
    grad.addColorStop(0.28, '#36366B');
    grad.addColorStop(0.43, '#BD5A57');
    grad.addColorStop(0.49, '#FFAA5C');
    grad.addColorStop(0.52, '#2B2435');
    grad.addColorStop(1.0, '#0C0F14');
  } else {
    grad.addColorStop(0.0, '#040812');
    grad.addColorStop(0.35, '#0B1630');
    grad.addColorStop(0.49, '#1B2D52');
    grad.addColorStop(0.51, '#0F131B');
    grad.addColorStop(1.0, '#06080D');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft atmospheric clouds
  if (timeOfDay !== 'night') {
    const cloudColor =
      isRain ? 'rgba(130,145,165,0.28)' :
      timeOfDay === 'sunset' ? 'rgba(255,190,140,0.22)' :
      timeOfDay === 'sunrise' ? 'rgba(255,215,175,0.22)' :
      'rgba(255,255,255,0.34)';
    ctx.fillStyle = cloudColor;
    for (let i = 0; i < 38; i++) {
      const cx = (i * 173 + 60) % 1024;
      const cy = 95 + (i % 7) * 20;
      const rw = 55 + (i % 5) * 24;
      const rh = 10 + (i % 4) * 5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Crisp night stars
    for (let i = 0; i < 240; i++) {
      const sx = (i * 97 + 19) % 1024;
      const sy = (i * 53 + 7) % 210;
      const r = i % 9 === 0 ? 1.5 : 0.8;
      ctx.fillStyle = `rgba(220,235,255,${0.25 + (i % 5) * 0.14})`;
      ctx.fillRect(sx, sy, r, r);
    }
  }

  // Sun / Moon bloom disk
  if (!isRain) {
    const sx = timeOfDay === 'sunrise' ? 240 : timeOfDay === 'sunset' ? 760 : 520;
    const sy = timeOfDay === 'day' ? 115 : timeOfDay === 'night' ? 130 : 232;
    const sr = timeOfDay === 'day' ? 85 : timeOfDay === 'night' ? 42 : 120;
    const sunGrad = ctx.createRadialGradient(sx, sy, 4, sx, sy, sr);
    if (timeOfDay === 'night') {
      sunGrad.addColorStop(0, 'rgba(220,235,255,0.92)');
      sunGrad.addColorStop(0.25, 'rgba(130,175,255,0.32)');
      sunGrad.addColorStop(1, 'rgba(130,175,255,0)');
    } else {
      sunGrad.addColorStop(0, 'rgba(255,252,235,0.98)');
      sunGrad.addColorStop(0.2, 'rgba(255,220,160,0.65)');
      sunGrad.addColorStop(1, 'rgba(255,150,80,0)');
    }
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle city horizon reflection band for rich automotive clearcoat reflections
  if (timeOfDay === 'night' || timeOfDay === 'sunset') {
    for (let x = 0; x < 1024; x += 22) {
      const h = 6 + ((x * 13) % 24);
      ctx.fillStyle = timeOfDay === 'night' ? 'rgba(60,130,245,0.22)' : 'rgba(255,165,90,0.18)';
      ctx.fillRect(x, 256 - h, 14, h);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates high-detail showroom HDR-like studio reflection strips texture
 * so glossy black car paint gleams like a commercial car configurator.
 */
export function createStudioEnvTexture(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(1024, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#2A3548');
  grad.addColorStop(0.28, '#46546C');
  grad.addColorStop(0.46, '#7C8BA3');
  grad.addColorStop(0.50, '#1B222E');
  grad.addColorStop(0.60, '#12161F');
  grad.addColorStop(1.0, '#090C12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Commercial car-configurator overhead light-tunnel softboxes
  const strips = [
    { x: 60, y: 34, w: 400, h: 46, col: '#FFFFFF' },
    { x: 560, y: 34, w: 400, h: 46, col: '#FFFFFF' },
    { x: 30, y: 128, w: 964, h: 28, col: '#EEF6FF' },
    { x: 90, y: 196, w: 320, h: 22, col: '#BFE2FF' },
    { x: 590, y: 196, w: 320, h: 22, col: '#FFF0DA' },
    { x: 180, y: 242, w: 664, h: 10, col: '#FFFFFF' },
  ];
  for (const s of strips) {
    ctx.save();
    ctx.shadowColor = s.col;
    ctx.shadowBlur = 32;
    ctx.fillStyle = s.col;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.restore();
  }

  // Crisp bright studio horizon rim (carves out the side crease of black paint!)
  ctx.fillStyle = 'rgba(235,244,255,0.72)';
  ctx.fillRect(0, 246, 1024, 8);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Rich multi-lobed volumetric drift tire smoke texture.
 */
export function createSmokePuffTexture(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  const lobes = [
    { x: 128, y: 128, r: 86, a: 0.55 },
    { x: 96, y: 112, r: 64, a: 0.48 },
    { x: 162, y: 118, r: 68, a: 0.48 },
    { x: 116, y: 158, r: 60, a: 0.42 },
    { x: 148, y: 152, r: 58, a: 0.42 },
    { x: 128, y: 92, r: 54, a: 0.44 },
  ];
  for (const l of lobes) {
    const g = ctx.createRadialGradient(l.x - 10, l.y - 12, 8, l.x, l.y, l.r);
    g.addColorStop(0.0, `rgba(255,255,255,${l.a})`);
    g.addColorStop(0.45, `rgba(232,238,246,${l.a * 0.72})`);
    g.addColorStop(0.78, `rgba(195,204,218,${l.a * 0.25})`);
    g.addColorStop(1.0, 'rgba(180,190,205,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-detail procedural automotive front grille & bumper mesh texture
 * modeled closely after the attached real Chevrolet reference photos.
 */
export function createHoneycombGrilleTexture(
  isBlackout: boolean,
  isChromeFrame: boolean,
  isDamas = false
): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(512, 256);

  if (isDamas) {
    ctx.fillStyle = '#F2F4F7';
    ctx.fillRect(0, 0, 512, 256);
    // Silver/champagne upper trim band around headlights
    ctx.fillStyle = '#C9C3B8';
    ctx.fillRect(0, 62, 512, 74);
    // Black lower ventilation grille slats
    ctx.fillStyle = '#181B20';
    ctx.fillRect(0, 148, 512, 108);
    ctx.fillStyle = '#2B313A';
    for (let y = 162; y < 245; y += 16) {
      ctx.fillRect(42, y, 428, 7);
    }
    // Signature orange Damas corner turn signals
    ctx.fillStyle = '#E85A17';
    ctx.fillRect(36, 174, 88, 28);
    ctx.fillRect(388, 174, 88, 28);
    ctx.strokeStyle = '#FF9C4D';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 174, 88, 28);
    ctx.strokeRect(388, 174, 88, 28);
  } else {
    ctx.fillStyle = '#090B0E';
    ctx.fillRect(0, 0, 512, 256);

    // Authentic honeycomb diamond lattice
    ctx.strokeStyle = isBlackout ? '#202630' : '#434C59';
    ctx.lineWidth = 4;
    const dx = 28;
    const dy = 18;
    for (let row = -1; row < 16; row++) {
      for (let col = -1; col < 20; col++) {
        const cx = col * dx + (row % 2 === 0 ? 0 : dx / 2);
        const cy = row * dy;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx + 12, cy - 3);
        ctx.lineTo(cx + 12, cy + 5);
        ctx.lineTo(cx, cy + 9);
        ctx.lineTo(cx - 12, cy + 5);
        ctx.lineTo(cx - 12, cy - 3);
        ctx.closePath();
        ctx.stroke();
      }
    }

    // Horizontal Malibu-style aerodynamic grille slats
    ctx.fillStyle = isBlackout ? '#12161D' : '#2E3540';
    for (let y = 24; y < 240; y += 36) {
      ctx.fillRect(0, y, 512, 7);
    }

    if (isChromeFrame) {
      ctx.strokeStyle = '#D8E0EA';
      ctx.lineWidth = 10;
      ctx.strokeRect(6, 6, 500, 244);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Crisp realistic multi-element projector headlight lens texture.
 */
export function createHeadlightTexture(
  spec: VehicleSpec,
  style: HeadlightStyle,
  isOn: boolean
): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(256, 128);
  // Smoked dark housing
  ctx.fillStyle = '#0D1016';
  ctx.fillRect(0, 0, 256, 128);

  const glowColor =
    style === 'electric-blue' ? '#62BEFF' :
    style === 'amber-drl' ? '#FFBE52' :
    style === 'halogen' ? '#FFE1A8' : '#F4F9FF';

  // Inner chrome reflector bowl lines
  ctx.strokeStyle = '#6C7686';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 112);

  // Dual projector lenses (signature Malibu 2 XL look!)
  const lenses = spec.headlightShape === 'round' ? [{ x: 128, y: 64, r: 42 }] : [{ x: 86, y: 58, r: 30 }, { x: 174, y: 56, r: 24 }];
  for (const l of lenses) {
    const g = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, l.r);
    g.addColorStop(0, isOn ? '#FFFFFF' : '#B8C4D4');
    g.addColorStop(0.45, isOn ? glowColor : '#5A6575');
    g.addColorStop(0.85, '#1D2430');
    g.addColorStop(1, '#090C11');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Razor-sharp LED DRL eyebrow / underline strip
  ctx.fillStyle = isOn ? glowColor : '#9AA6B6';
  ctx.fillRect(10, 96, 236, 14);
  if (spec.id === 'damas' || spec.id === 'labo') {
    ctx.fillStyle = '#E85A17';
    ctx.fillRect(198, 12, 48, 104);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Dual-element glowing LED taillight texture matching real Malibu 2 XL rear signature.
 */
export function createTaillightTexture(style: TaillightStyle): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(256, 128);
  ctx.fillStyle = style === 'smoked' ? '#170608' : style === 'clear' ? '#B9C0C8' : '#2C070A';
  ctx.fillRect(0, 0, 256, 128);

  const red = style === 'smoked' ? '#A81018' : '#F01E28';
  const bright = style === 'smoked' ? '#E3313A' : '#FF5C62';

  // Signature dual C-wing / horizontal LED bars
  ctx.fillStyle = red;
  ctx.fillRect(14, 18, 228, 30);
  ctx.fillRect(14, 64, 160, 26);
  ctx.fillStyle = bright;
  ctx.fillRect(22, 24, 212, 12);
  ctx.fillRect(22, 70, 144, 10);

  // Clear reverse light bar
  ctx.fillStyle = '#EEF2F6';
  ctx.fillRect(184, 70, 56, 18);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Realistic multi-layer brake rotor texture (cross-drilled or carbon-ceramic).
 */
export function createBrakeRotorTexture(type: CarTuningConfig['brakeDisc']): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(256, 256);
  ctx.fillStyle = type === 'carbon-ceramic' ? '#363940' : '#9AA4B2';
  ctx.beginPath();
  ctx.arc(128, 128, 126, 0, Math.PI * 2);
  ctx.fill();

  // Brushed concentric scoring rings
  for (let r = 46; r < 120; r += 4) {
    ctx.strokeStyle = r % 8 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dark center hat
  ctx.fillStyle = '#20242A';
  ctx.beginPath();
  ctx.arc(128, 128, 44, 0, Math.PI * 2);
  ctx.fill();

  // Cross-drilled cooling holes
  if (type === 'drilled' || type === 'carbon-ceramic') {
    ctx.fillStyle = '#0D0F12';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      for (const rr of [66, 86, 106]) {
        const ang = a + (rr - 66) * 0.008;
        ctx.beginPath();
        ctx.arc(128 + Math.cos(ang) * rr, 128 + Math.sin(ang) * rr, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates high-contrast curved side window reflection texture for glossy glass look.
 */
export function createSideWindowGlassTexture(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(512, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, '#101924');
  g.addColorStop(0.45, '#2A394D');
  g.addColorStop(0.50, '#0E1520');
  g.addColorStop(1.0, '#070B11');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle diagonal studio specular sheen
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(80, 0);
  ctx.lineTo(140, 0);
  ctx.lineTo(60, 128);
  ctx.lineTo(0, 128);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(290, 0);
  ctx.lineTo(355, 0);
  ctx.lineTo(275, 128);
  ctx.lineTo(210, 128);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Ultra-smooth feathered radial headlight ground projection texture (zero hard polygon edges!).
 */
export function createSoftHeadlightPoolTexture(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);
  const g = ctx.createRadialGradient(128, 430, 12, 128, 250, 235);
  g.addColorStop(0.0, 'rgba(255,250,235,0.42)');
  g.addColorStop(0.32, 'rgba(245,248,255,0.22)');
  g.addColorStop(0.68, 'rgba(215,230,255,0.06)');
  g.addColorStop(1.0, 'rgba(200,220,255,0.0)');
  ctx.save();
  ctx.translate(128, 260);
  ctx.scale(0.56, 1.0);
  ctx.translate(-128, -260);
  ctx.fillStyle = g;
  ctx.fillRect(-120, -20, 496, 560);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Authentic green Uzbekistan highway directional signboard canvas texture.
 */
export function createHighwaySignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(512, 128);
  ctx.fillStyle = '#0D6B4B';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 48);

  ctx.fillStyle = '#E2F5EE';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 256, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

