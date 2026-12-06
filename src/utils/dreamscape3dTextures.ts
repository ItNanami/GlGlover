import * as THREE from 'three';
import type { RealityTheme } from '../types';

export function createProceduralConcreteBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const shade = 102 + ((i * 29) % 54);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 8);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Wide 4-way scramble crossing plaza surface with diagonal stripes, stop bars & central reticle. */
export function createIntersectionCenterTexture(
  maxAnisotropy: number,
  mode: RealityTheme
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const isMidnight = mode === 'midnight';
  const isRiso = mode === 'risograph';

  // Base road asphalt / blueprint surface (calibrated contrast so white zebra lines pop)
  ctx.fillStyle = isMidnight ? '#091024' : isRiso ? '#D9D2C3' : '#9EB1CC';
  ctx.fillRect(0, 0, 1024, 1024);

  // Fine asphalt speckle
  ctx.fillStyle = isMidnight
    ? 'rgba(148, 163, 184, 0.05)'
    : 'rgba(15, 23, 42, 0.045)';
  for (let i = 0; i < 1600; i++) {
    const x = (i * 179) % 1024;
    const y = (i * 313) % 1024;
    ctx.fillRect(x, y, 3, 3);
  }

  // Subtle architectural grid
  ctx.strokeStyle = isMidnight
    ? 'rgba(96, 165, 250, 0.16)'
    : isRiso
      ? 'rgba(0, 56, 168, 0.18)'
      : 'rgba(0, 34, 255, 0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 1024; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // 4-Way Perimeter Zebra Crosswalks along the edges of the intersection square
  const stripeColor = isMidnight ? 'rgba(241, 245, 249, 0.86)' : '#FFFFFF';
  ctx.fillStyle = stripeColor;

  // North & South zebra bands
  for (let x = 210; x <= 786; x += 48) {
    ctx.fillRect(x, 36, 26, 124);
    ctx.fillRect(x, 864, 26, 124);
  }
  // West & East zebra bands
  for (let y = 210; y <= 786; y += 48) {
    ctx.fillRect(36, y, 124, 26);
    ctx.fillRect(864, y, 124, 26);
  }

  // Diagonal Japanese Scramble Crossing Strips (Shibuya-style X crossing)
  ctx.save();
  ctx.translate(512, 512);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = isMidnight ? 'rgba(226, 232, 240, 0.52)' : 'rgba(255, 255, 255, 0.78)';
  for (let pos = -350; pos <= 350; pos += 54) {
    if (Math.abs(pos) < 85) continue; // Keep center medallion crisp
    ctx.fillRect(pos - 11, -36, 22, 72);
    ctx.fillRect(-36, pos - 11, 72, 22);
  }
  ctx.restore();

  // Inner Klein-Blue Guidance Box
  ctx.strokeStyle = isMidnight ? '#3B82F6' : isRiso ? '#0038A8' : '#0022FF';
  ctx.lineWidth = 10;
  ctx.strokeRect(184, 184, 656, 656);

  // Central Crimson Reticle & 04:44 Medallion beneath Seraphim
  ctx.strokeStyle = '#E11D48';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(512, 512, 86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isMidnight ? '#60A5FA' : '#0022FF';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(512, 512, 114, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cardinal crosshair ticks
  ctx.fillStyle = '#E11D48';
  ctx.fillRect(508, 388, 8, 36);
  ctx.fillRect(508, 600, 8, 36);
  ctx.fillRect(388, 508, 36, 8);
  ctx.fillRect(600, 508, 36, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Avenue road texture (repeats along each of the 4 cardinal arms of the intersection). */
export function createRoadSurfaceTexture(
  maxAnisotropy: number,
  mode: RealityTheme
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const isMidnight = mode === 'midnight';
  const isRiso = mode === 'risograph';

  ctx.fillStyle = isMidnight ? '#080F22' : isRiso ? '#DCD5C6' : '#A4B6D0';
  ctx.fillRect(0, 0, 512, 512);

  // Blueprint / Risograph Grid Lines
  ctx.strokeStyle = isMidnight
    ? 'rgba(96, 165, 250, 0.2)'
    : isRiso
      ? 'rgba(0, 56, 168, 0.22)'
      : 'rgba(0, 34, 255, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Klein-Blue Road Edge Shoulders
  ctx.fillStyle = isMidnight ? '#2563EB' : isRiso ? '#0038A8' : '#0022FF';
  ctx.fillRect(28, 0, 12, 512);
  ctx.fillRect(472, 0, 12, 512);

  // White Inner Lane Dividers
  ctx.fillStyle = isMidnight ? 'rgba(226, 232, 240, 0.55)' : 'rgba(255, 255, 255, 0.85)';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(142, y, 6, 30);
    ctx.fillRect(364, y, 6, 30);
  }

  // Center Double Dashed Crimson Suture Line
  ctx.fillStyle = '#E11D48';
  for (let y = 10; y < 512; y += 52) {
    ctx.fillRect(247, y, 6, 28);
    ctx.fillRect(259, y, 6, 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Raised urban concrete sidewalk with Japanese tactile yellow/cobalt curb accents. */
export function createSidewalkTexture(
  maxAnisotropy: number,
  mode: RealityTheme
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const isMidnight = mode === 'midnight';
  const isRiso = mode === 'risograph';

  ctx.fillStyle = isMidnight ? '#131C31' : isRiso ? '#E2DCCE' : '#CBD5E1';
  ctx.fillRect(0, 0, 256, 256);

  // Concrete paving tile joints
  ctx.strokeStyle = isMidnight ? 'rgba(148, 163, 184, 0.22)' : 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  // Tactile braille paving strip near inner border
  ctx.fillStyle = isMidnight ? '#CA8A04' : '#EAB308';
  ctx.fillRect(14, 0, 14, 256);
  ctx.fillStyle = isMidnight ? '#713F12' : '#A16207';
  for (let y = 6; y < 256; y += 16) {
    ctx.fillRect(17, y, 8, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createStreetNameplateTexture(
  maxAnisotropy: number,
  title: string,
  subtitle: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0022FF';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 48);

  ctx.fillStyle = '#BFDBFE';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(subtitle, 256, 94);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPayphoneHeaderTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070B19';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#10B981';
  ctx.fillRect(0, 0, 256, 14);
  ctx.fillStyle = '#E11D48';
  ctx.fillRect(0, 82, 256, 14);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('公衆電話 04:44', 128, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTrafficArrowSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0022FF';
  ctx.beginPath();
  ctx.arc(128, 128, 110, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(156, 196);
  ctx.lineTo(156, 124);
  ctx.quadraticCurveTo(156, 86, 116, 86);
  ctx.lineTo(78, 86);
  ctx.moveTo(106, 58);
  ctx.lineTo(74, 86);
  ctx.lineTo(106, 114);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPedestrianTriangleSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#070B19';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 18);
  ctx.lineTo(238, 228);
  ctx.lineTo(18, 228);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0022FF';
  ctx.beginPath();
  ctx.moveTo(128, 38);
  ctx.lineTo(220, 214);
  ctx.lineTo(36, 214);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(66, 192, 124, 10);
  ctx.beginPath();
  ctx.arc(128, 98, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 114);
  ctx.lineTo(124, 152);
  ctx.moveTo(126, 122);
  ctx.lineTo(104, 148);
  ctx.moveTo(126, 122);
  ctx.lineTo(150, 146);
  ctx.moveTo(124, 152);
  ctx.lineTo(108, 188);
  ctx.moveTo(124, 152);
  ctx.lineTo(146, 188);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBusStopSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0022FF';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#0022FF';
  ctx.fillRect(28, 118, 200, 20);

  ctx.fillStyle = '#070B19';
  ctx.fillRect(82, 54, 92, 44);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(92, 62, 32, 20);
  ctx.fillRect(132, 62, 32, 20);

  ctx.fillStyle = '#E11D48';
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('00', 128, 178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createVendingFrontTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = '#0022FF';
  ctx.fillRect(0, 340, 256, 172);
  ctx.strokeStyle = '#070B19';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 504);

  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(24, 28, 208, 236);
  ctx.strokeStyle = '#0022FF';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 28, 208, 236);

  const colors = ['#0022FF', '#E11D48', '#0284C7', '#0F172A'];
  for (let row = 0; row < 3; row++) {
    const shelfY = 92 + row * 74;
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(28, shelfY, 200, 6);
    for (let col = 0; col < 5; col++) {
      ctx.fillStyle = colors[(row + col) % colors.length];
      ctx.fillRect(38 + col * 38, shelfY - 44, 24, 42);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(42 + col * 38, shelfY - 30, 16, 8);
    }
  }

  ctx.fillStyle = '#070B19';
  ctx.fillRect(148, 282, 84, 38);
  ctx.fillStyle = '#E11D48';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('04:44', 190, 301);

  ctx.fillStyle = '#050919';
  ctx.fillRect(36, 396, 184, 72);
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 396, 184, 72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createOcularBeadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = '#0022FF';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 64, 34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#070B19';
  ctx.beginPath();
  ctx.arc(128, 64, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E11D48';
  ctx.beginPath();
  ctx.arc(128, 64, 7, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(7, 11, 25, 0.55)');
  grad.addColorStop(1, 'rgba(7, 11, 25, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
