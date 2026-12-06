import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Compass, Eye, Palette, X } from 'lucide-react';
import type { Entity, RealityTheme } from '../types';

interface Dreamscape3DModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTheme: RealityTheme;
  entities: Entity[];
  onSelectEntity: (entity: Entity) => void;
}

type CameraPresetKey = 'avenue' | 'busstop' | 'halo' | 'canopy';

const CAMERA_PRESETS: Record<
  CameraPresetKey,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  avenue: {
    pos: [0, 3.5, 19.5],
    target: [0, 6.2, -5],
    label: 'Đại Lộ Vạch Trắng',
  },
  busstop: {
    pos: [2.4, 2.45, 6.9],
    target: [-4.6, 1.75, 2.2],
    label: 'Đình Lưu Số 0',
  },
  halo: {
    pos: [5.2, 9.0, 6.2],
    target: [0, 8.6, -7.5],
    label: 'Hào Quang Lục Dực',
  },
  canopy: {
    pos: [-8.4, 11.4, 12.2],
    target: [0, 6.2, -5],
    label: 'Vòm Cáp Cao Thế',
  },
};

// Reusable module-scope math objects (Zero GC inside render loop)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _moveDelta = new THREE.Vector3();
const _dummyMat = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _dummyColor = new THREE.Color();

function createProceduralConcreteBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3200; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const shade = 105 + ((i * 29) % 50);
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

function createRoadSurfaceTexture(
  maxAnisotropy: number,
  mode: RealityTheme
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const isMidnight = mode === 'midnight';
  const isRiso = mode === 'risograph';

  ctx.fillStyle = isMidnight ? '#070D20' : isRiso ? '#F2EFE6' : '#EDF3FC';
  ctx.fillRect(0, 0, 512, 512);

  // Blueprint / Risograph Grid Lines
  ctx.strokeStyle = isMidnight
    ? 'rgba(96, 165, 250, 0.24)'
    : isRiso
      ? 'rgba(0, 56, 168, 0.26)'
      : 'rgba(0, 34, 255, 0.16)';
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

  // Klein-Blue Side Stripes
  ctx.fillStyle = isMidnight ? '#2563EB' : isRiso ? '#0038A8' : '#0022FF';
  ctx.fillRect(64, 0, 10, 512);
  ctx.fillRect(438, 0, 10, 512);

  // White Pedestrian Crosswalk Bars at Midpoint
  ctx.fillStyle = isMidnight ? 'rgba(226, 232, 240, 0.88)' : '#FFFFFF';
  for (let x = 96; x < 416; x += 48) {
    ctx.fillRect(x, 210, 26, 92);
  }

  // Center Dashed Crimson Suture Line
  ctx.fillStyle = '#E11D48';
  for (let y = 12; y < 512; y += 56) {
    ctx.fillRect(253, y, 6, 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createTrafficArrowSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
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

  // Curved Japanese Guidance Arrow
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

function createPedestrianTriangleSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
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

function createBusStopSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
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

  // Stylized Bus Glyph Top Half
  ctx.fillStyle = '#070B19';
  ctx.fillRect(82, 54, 92, 44);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(92, 62, 32, 20);
  ctx.fillRect(132, 62, 32, 20);

  // Crimson Route 00 Emblem Bottom Half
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

function createVendingFrontTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // White & Klein-Blue Enamel Chassis
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = '#0022FF';
  ctx.fillRect(0, 340, 256, 172);
  ctx.strokeStyle = '#070B19';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 504);

  // Glowing Beverage Showcase Window
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(24, 28, 208, 236);
  ctx.strokeStyle = '#0022FF';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 28, 208, 236);

  // 3 Shelves of Stylized Cans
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

  // Digital 04:44 LED Panel & Coin Slot
  ctx.fillStyle = '#070B19';
  ctx.fillRect(148, 282, 84, 38);
  ctx.fillStyle = '#E11D48';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('04:44', 190, 301);

  // Dispenser Flap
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

function createOcularBeadTexture(maxAnisotropy: number): THREE.CanvasTexture {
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

function createContactShadowTexture(): THREE.CanvasTexture {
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

const NEXT_THEME_ORDER: RealityTheme[] = ['daylight', 'risograph', 'midnight'];
const THEME_DISPLAY_LABEL: Record<RealityTheme, string> = {
  daylight: 'Bạch Nhật Klein',
  risograph: 'Bản Khắc Lam',
  midnight: 'Chạng Vạng Nhiễu',
};

export const Dreamscape3DModal: React.FC<Dreamscape3DModalProps> = ({
  isOpen,
  onClose,
  initialTheme,
  entities,
  onSelectEntity,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [sceneTheme, setSceneTheme] = useState<RealityTheme>(initialTheme);
  const [preset, setPreset] = useState<CameraPresetKey>('avenue');
  const [wingSpeed, setWingSpeed] = useState<number>(1.0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [selectedBeaconIndex, setSelectedBeaconIndex] = useState<number>(0);
  const [hoveredBeaconIndex, setHoveredBeaconIndex] = useState<number | null>(null);

  const presetRef = useRef<{ active: boolean; key: CameraPresetKey }>({
    active: false,
    key: 'avenue',
  });
  const wingSpeedRef = useRef<number>(1.0);
  const themeUpdaterRef = useRef<((theme: RealityTheme) => void) | null>(null);
  const entitiesRef = useRef<Entity[]>(entities);
  const onSelectEntityRef = useRef(onSelectEntity);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    entitiesRef.current = entities;
  }, [entities]);

  useEffect(() => {
    onSelectEntityRef.current = onSelectEntity;
  }, [onSelectEntity]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    setSceneTheme(initialTheme);
  }, [initialTheme]);

  useEffect(() => {
    wingSpeedRef.current = wingSpeed;
  }, [wingSpeed]);

  useEffect(() => {
    if (themeUpdaterRef.current) {
      themeUpdaterRef.current(sceneTheme);
    }
  }, [sceneTheme]);

  const handleSelectPreset = (nextPreset: CameraPresetKey) => {
    setPreset(nextPreset);
    presetRef.current = { active: true, key: nextPreset };
  };

  useEffect(() => {
    if (!isOpen) return;
    const container = canvasMountRef.current;
    if (!container) return;

    // 1. Software WebGL Guard (per threejs & ultra-mode skills)
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const handleContextLost = (event: Event) => {
      event.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio PBR Reflections for Liquid-Chrome Splines, Glass & Wings
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.035).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || window.innerWidth) /
        (container.clientHeight || window.innerHeight),
      0.1,
      180
    );
    camera.position.set(...CAMERA_PRESETS.avenue.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.avenue.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 3.2;
    controls.maxDistance = 44;
    controls.update();

    const onControlStart = () => {
      presetRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // 2. Balanced Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.22);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.25);
    keyLight.position.set(14, 24, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.camera.left = -22;
    keyLight.shadow.camera.right = 22;
    keyLight.shadow.camera.top = 22;
    keyLight.shadow.camera.bottom = -22;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x2563eb, 1.45);
    rimLight.position.set(-14, 14, -18);
    scene.add(rimLight);

    const shrinePointLight = new THREE.PointLight(0x60a5fa, 1.8, 11, 1.6);
    shrinePointLight.position.set(-3.9, 2.2, 2.2);
    scene.add(shrinePointLight);

    // 3. Procedural Textures & Calibrated PBR Materials
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const concreteBump = createProceduralConcreteBumpTexture(maxAniso);
    const dayRoadTex = createRoadSurfaceTexture(maxAniso, 'daylight');
    const risoRoadTex = createRoadSurfaceTexture(maxAniso, 'risograph');
    const nightRoadTex = createRoadSurfaceTexture(maxAniso, 'midnight');
    const signTex = createTrafficArrowSignTexture(maxAniso);
    const pedTriangleTex = createPedestrianTriangleSignTexture(maxAniso);
    const busStopSignTex = createBusStopSignTexture(maxAniso);
    const vendingFrontTex = createVendingFrontTexture(maxAniso);
    const ocularBeadTex = createOcularBeadTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    const disposables: Array<{ dispose: () => void }> = [
      envTexture,
      concreteBump,
      dayRoadTex,
      risoRoadTex,
      nightRoadTex,
      signTex,
      pedTriangleTex,
      busStopSignTex,
      vendingFrontTex,
      ocularBeadTex,
      shadowTex,
    ];

    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4f0,
      roughness: 0.84,
      metalness: 0.06,
      bumpMap: concreteBump,
      bumpScale: 0.03,
    });
    const galvanizedSteelMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.28,
      metalness: 0.88,
    });
    const liquidChromeMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.07,
      metalness: 0.98,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });
    const shelterGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.1,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 0.9,
      depthWrite: false,
      clearcoat: 1.0,
    });
    const warmWoodMat = new THREE.MeshStandardMaterial({
      color: 0x9a6b4c,
      roughness: 0.68,
      metalness: 0.05,
    });
    const cobaltSignMat = new THREE.MeshStandardMaterial({
      color: 0x0022ff,
      roughness: 0.34,
      metalness: 0.26,
    });
    const ceramicInsulatorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.14,
      metalness: 0.1,
    });
    const streetLampGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.1,
    });
    const crimsonCoreMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0xe11d48,
      emissiveIntensity: 0.78,
      roughness: 0.22,
      metalness: 0.42,
    });
    const ocularBeadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ocularBeadTex,
      roughness: 0.2,
      metalness: 0.12,
    });
    const cableMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.62,
      metalness: 0.22,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    });
    const arrowSignFaceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: signTex,
      roughness: 0.28,
      metalness: 0.15,
    });
    const busStopSignFaceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: busStopSignTex,
      roughness: 0.28,
      metalness: 0.15,
    });
    const vendingFrontMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: vendingFrontTex,
      emissive: 0x38bdf8,
      emissiveMap: vendingFrontTex,
      emissiveIntensity: 0.38,
      roughness: 0.24,
      metalness: 0.2,
    });
    const vendingChassisMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.32,
      metalness: 0.35,
    });
    const pedTriangleSignMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pedTriangleTex,
      transparent: true,
      alphaTest: 0.25,
      side: THREE.DoubleSide,
      roughness: 0.3,
      metalness: 0.15,
    });

    disposables.push(
      concreteMat,
      galvanizedSteelMat,
      liquidChromeMat,
      shelterGlassMat,
      warmWoodMat,
      cobaltSignMat,
      ceramicInsulatorMat,
      streetLampGlowMat,
      crimsonCoreMat,
      ocularBeadMat,
      cableMat,
      shadowMat,
      arrowSignFaceMat,
      busStopSignFaceMat,
      vendingFrontMat,
      vendingChassisMat,
      pedTriangleSignMat
    );

    // 4. Ground Plane & Road Strip (Disjoint Y >= 0.025 to prevent Z-fighting)
    const outerTerrainGeo = new THREE.PlaneGeometry(220, 220);
    const outerTerrainMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.92,
      metalness: 0.02,
    });
    const outerTerrain = new THREE.Mesh(outerTerrainGeo, outerTerrainMat);
    outerTerrain.rotation.x = -Math.PI / 2;
    outerTerrain.position.y = 0;
    outerTerrain.receiveShadow = true;
    scene.add(outerTerrain);

    const roadGeo = new THREE.PlaneGeometry(11.4, 78);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: dayRoadTex,
      roughness: 0.7,
      metalness: 0.08,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0.026, -5);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    disposables.push(outerTerrainGeo, outerTerrainMat, roadGeo, roadMat);

    // 5. Composite Japanese Utility Poles with LatheGeometry Ribbed Insulators + Streetlamps
    const poleGeo = new THREE.CylinderGeometry(0.16, 0.26, 10.6, 16);
    const crossarmGeo = new THREE.BoxGeometry(2.45, 0.11, 0.14);

    // Ribbed Ceramic Insulator via LatheGeometry
    const insulatorLathePts = [
      new THREE.Vector2(0.02, 0),
      new THREE.Vector2(0.085, 0.03),
      new THREE.Vector2(0.045, 0.07),
      new THREE.Vector2(0.09, 0.11),
      new THREE.Vector2(0.045, 0.15),
      new THREE.Vector2(0.08, 0.19),
      new THREE.Vector2(0.03, 0.24),
      new THREE.Vector2(0.0, 0.25),
    ];
    const insulatorGeo = new THREE.LatheGeometry(insulatorLathePts, 14);

    const lampArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.55, 0.35, 0),
      new THREE.Vector3(1.25, 0.42, 0),
    ]);
    const lampArmGeo = new THREE.TubeGeometry(lampArmCurve, 12, 0.032, 8, false);
    const lampHoodGeo = new THREE.CylinderGeometry(0.12, 0.26, 0.11, 14);
    const lampBulbGeo = new THREE.SphereGeometry(0.11, 12, 12);

    const transformerBodyGeo = new THREE.CylinderGeometry(0.36, 0.34, 1.05, 18);
    const transformerCapGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.09, 18);
    const signDiscGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.05, 24);
    const pedSignPlaneGeo = new THREE.PlaneGeometry(1.18, 1.18);
    const kanjiPlateGeo = new THREE.BoxGeometry(0.24, 1.35, 0.04);
    const contactShadowGeo = new THREE.CircleGeometry(1.4, 24);
    contactShadowGeo.rotateX(-Math.PI / 2);

    disposables.push(
      poleGeo,
      crossarmGeo,
      insulatorGeo,
      lampArmGeo,
      lampHoodGeo,
      lampBulbGeo,
      transformerBodyGeo,
      transformerCapGeo,
      signDiscGeo,
      pedSignPlaneGeo,
      kanjiPlateGeo,
      contactShadowGeo
    );

    const buildUtilityPoleGroup = (
      hasTransformer: boolean,
      signSide: number,
      includePedTriangle: boolean
    ): THREE.Group => {
      const group = new THREE.Group();

      const shadowDisc = new THREE.Mesh(contactShadowGeo, shadowMat);
      shadowDisc.position.y = 0.03;
      group.add(shadowDisc);

      const trunk = new THREE.Mesh(poleGeo, concreteMat);
      trunk.position.y = 5.3;
      trunk.castShadow = !isSoftwareGl;
      trunk.receiveShadow = true;
      group.add(trunk);

      const upperArm = new THREE.Mesh(crossarmGeo, galvanizedSteelMat);
      upperArm.position.set(0, 9.65, 0);
      group.add(upperArm);

      const lowerArm = new THREE.Mesh(crossarmGeo, galvanizedSteelMat);
      lowerArm.position.set(0, 8.55, 0);
      group.add(lowerArm);

      [-0.95, 0, 0.95].forEach((offsetX) => {
        const ins1 = new THREE.Mesh(insulatorGeo, ceramicInsulatorMat);
        ins1.position.set(offsetX, 9.7, 0);
        group.add(ins1);

        const ins2 = new THREE.Mesh(insulatorGeo, ceramicInsulatorMat);
        ins2.position.set(offsetX, 8.6, 0);
        group.add(ins2);
      });

      // Cantilevered Streetlamp Extending Toward Avenue
      const lampGroup = new THREE.Group();
      lampGroup.position.set(0, 6.05, 0);
      if (signSide < 0) {
        lampGroup.scale.x = -1;
      }
      const armMesh = new THREE.Mesh(lampArmGeo, galvanizedSteelMat);
      const hoodMesh = new THREE.Mesh(lampHoodGeo, galvanizedSteelMat);
      hoodMesh.position.set(1.25, 0.41, 0);
      const bulbMesh = new THREE.Mesh(lampBulbGeo, streetLampGlowMat);
      bulbMesh.position.set(1.25, 0.33, 0);
      lampGroup.add(armMesh, hoodMesh, bulbMesh);
      group.add(lampGroup);

      if (hasTransformer) {
        const transBody = new THREE.Mesh(transformerBodyGeo, galvanizedSteelMat);
        transBody.position.set(signSide * 0.52, 7.15, 0);
        transBody.castShadow = !isSoftwareGl;
        group.add(transBody);

        const transCap = new THREE.Mesh(transformerCapGeo, cobaltSignMat);
        transCap.position.set(signSide * 0.52, 7.71, 0);
        group.add(transCap);
      }

      const plate = new THREE.Mesh(kanjiPlateGeo, cobaltSignMat);
      plate.position.set(0, 3.1, 0.23);
      group.add(plate);

      const signMesh = new THREE.Mesh(signDiscGeo, [
        galvanizedSteelMat,
        arrowSignFaceMat,
        arrowSignFaceMat,
      ]);
      signMesh.rotation.x = Math.PI / 2;
      signMesh.position.set(signSide * 0.74, 4.75, 0.14);
      group.add(signMesh);

      if (includePedTriangle) {
        const pedMesh = new THREE.Mesh(pedSignPlaneGeo, pedTriangleSignMat);
        pedMesh.position.set(signSide * 0.74, 3.45, 0.18);
        group.add(pedMesh);
      }

      return group;
    };

    const poleZPositions = [10, -2, -14, -26];
    const leftCrossarmPoints: THREE.Vector3[] = [];
    const rightCrossarmPoints: THREE.Vector3[] = [];

    poleZPositions.forEach((zPos, idx) => {
      const leftPole = buildUtilityPoleGroup(idx % 2 === 0, 1, idx === 0 || idx === 2);
      leftPole.position.set(-5.6, 0, zPos);
      scene.add(leftPole);

      const rightPole = buildUtilityPoleGroup(idx % 2 === 1, -1, idx === 1);
      rightPole.position.set(5.6, 0, zPos);
      scene.add(rightPole);

      leftCrossarmPoints.push(new THREE.Vector3(-5.6, 9.88, zPos));
      rightCrossarmPoints.push(new THREE.Vector3(5.6, 9.88, zPos));
    });

    // Hanging Catenary Powerlines
    const buildCatenarySpan = (
      a: THREE.Vector3,
      b: THREE.Vector3,
      sag: number,
      xOffset: number
    ) => {
      const mid = new THREE.Vector3(
        (a.x + b.x) / 2 + xOffset,
        (a.y + b.y) / 2 - sag,
        (a.z + b.z) / 2
      );
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(a.x + xOffset, a.y, a.z),
        mid,
        new THREE.Vector3(b.x + xOffset, b.y, b.z),
      ]);
      const geo = new THREE.TubeGeometry(curve, 16, 0.025, 6, false);
      disposables.push(geo);
      scene.add(new THREE.Mesh(geo, cableMat));
    };

    for (let i = 0; i < leftCrossarmPoints.length - 1; i++) {
      [-0.95, 0, 0.95].forEach((xOff, k) => {
        buildCatenarySpan(
          leftCrossarmPoints[i],
          leftCrossarmPoints[i + 1],
          0.55 + k * 0.12,
          xOff
        );
        buildCatenarySpan(
          rightCrossarmPoints[i],
          rightCrossarmPoints[i + 1],
          0.55 + k * 0.12,
          xOff
        );
      });
      buildCatenarySpan(leftCrossarmPoints[i], rightCrossarmPoints[i], 0.85, 0);
    }

    // 6. Composite Landmark: Đình Lưu Số 0 (Suburban Concrete Bus Stop + Vending Shrine)
    const busStopGroup = new THREE.Group();
    busStopGroup.position.set(-4.85, 0, 2.2);
    busStopGroup.rotation.y = Math.PI / 2; // Faces the road (+X)
    scene.add(busStopGroup);

    const shelterShadowGeo = new THREE.CircleGeometry(3.2, 28);
    shelterShadowGeo.rotateX(-Math.PI / 2);
    const shelterShadow = new THREE.Mesh(shelterShadowGeo, shadowMat);
    shelterShadow.position.y = 0.032;
    busStopGroup.add(shelterShadow);

    const curbPlatformGeo = new THREE.BoxGeometry(4.4, 0.14, 1.95);
    const curbPlatform = new THREE.Mesh(curbPlatformGeo, concreteMat);
    curbPlatform.position.set(0, 0.07, 0);
    curbPlatform.receiveShadow = true;
    busStopGroup.add(curbPlatform);

    const shelterPillarGeo = new THREE.CylinderGeometry(0.065, 0.065, 2.45, 12);
    [-1.35, 0.45].forEach((px) => {
      const post = new THREE.Mesh(shelterPillarGeo, galvanizedSteelMat);
      post.position.set(px, 1.36, -0.58);
      post.castShadow = !isSoftwareGl;
      busStopGroup.add(post);
    });

    const rearGlassGeo = new THREE.BoxGeometry(1.72, 1.85, 0.04);
    const rearGlass = new THREE.Mesh(rearGlassGeo, shelterGlassMat);
    rearGlass.position.set(-0.45, 1.32, -0.58);
    rearGlass.renderOrder = 2;
    busStopGroup.add(rearGlass);

    const roofDeckGeo = new THREE.BoxGeometry(2.35, 0.12, 1.55);
    const roofDeck = new THREE.Mesh(roofDeckGeo, concreteMat);
    roofDeck.position.set(-0.45, 2.62, -0.12);
    roofDeck.rotation.x = 0.06;
    roofDeck.castShadow = !isSoftwareGl;
    busStopGroup.add(roofDeck);

    const roofFasciaGeo = new THREE.BoxGeometry(2.39, 0.14, 0.08);
    const roofFascia = new THREE.Mesh(roofFasciaGeo, cobaltSignMat);
    roofFascia.position.set(-0.45, 2.66, 0.65);
    busStopGroup.add(roofFascia);

    // Slatted Wooden Bench inside Shelter
    const benchSeatGeo = new THREE.BoxGeometry(1.48, 0.07, 0.44);
    const benchBackGeo = new THREE.BoxGeometry(1.48, 0.28, 0.05);
    const benchLegGeo = new THREE.BoxGeometry(0.08, 0.44, 0.36);

    const benchSeat = new THREE.Mesh(benchSeatGeo, warmWoodMat);
    benchSeat.position.set(-0.45, 0.58, -0.25);
    busStopGroup.add(benchSeat);

    const benchBack = new THREE.Mesh(benchBackGeo, warmWoodMat);
    benchBack.position.set(-0.45, 0.85, -0.45);
    busStopGroup.add(benchBack);

    [-1.05, 0.15].forEach((lx) => {
      const leg = new THREE.Mesh(benchLegGeo, galvanizedSteelMat);
      leg.position.set(lx, 0.36, -0.25);
      busStopGroup.add(leg);
    });

    // Illuminated 04:44 Beverage Vending Machine Shrine
    const vendingGeo = new THREE.BoxGeometry(0.96, 1.92, 0.74);
    const vendingMesh = new THREE.Mesh(vendingGeo, [
      vendingChassisMat,
      vendingChassisMat,
      cobaltSignMat,
      vendingChassisMat,
      vendingFrontMat, // +Z front facing road
      vendingChassisMat,
    ]);
    vendingMesh.position.set(1.32, 1.1, -0.2);
    vendingMesh.castShadow = !isSoftwareGl;
    busStopGroup.add(vendingMesh);

    // Japanese Route 00 Bus Stop Signpost
    const stopPoleGeo = new THREE.CylinderGeometry(0.038, 0.045, 2.35, 10);
    const stopSignDiscGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.045, 24);
    const schedulePlateGeo = new THREE.BoxGeometry(0.34, 0.48, 0.035);

    const stopPole = new THREE.Mesh(stopPoleGeo, galvanizedSteelMat);
    stopPole.position.set(-1.82, 1.31, 0.45);
    busStopGroup.add(stopPole);

    const stopDisc = new THREE.Mesh(stopSignDiscGeo, [
      cobaltSignMat,
      busStopSignFaceMat,
      busStopSignFaceMat,
    ]);
    stopDisc.rotation.x = Math.PI / 2;
    stopDisc.position.set(-1.82, 2.52, 0.45);
    busStopGroup.add(stopDisc);

    const schedulePlate = new THREE.Mesh(schedulePlateGeo, vendingChassisMat);
    schedulePlate.position.set(-1.82, 1.55, 0.49);
    busStopGroup.add(schedulePlate);

    disposables.push(
      shelterShadowGeo,
      curbPlatformGeo,
      shelterPillarGeo,
      rearGlassGeo,
      roofDeckGeo,
      roofFasciaGeo,
      benchSeatGeo,
      benchBackGeo,
      benchLegGeo,
      vendingGeo,
      stopPoleGeo,
      stopSignDiscGeo,
      schedulePlateGeo
    );

    // 7. Interactive Entity Signal Beacons along the Avenue (Raycast Layer 1)
    const beaconPedestalGeo = new THREE.CylinderGeometry(0.24, 0.32, 0.65, 8);
    const beaconCrystalGeo = new THREE.OctahedronGeometry(0.32, 0);
    const beaconRingGeo = new THREE.TorusGeometry(0.46, 0.03, 10, 32);
    const beaconHitProxyGeo = new THREE.BoxGeometry(1.1, 2.2, 1.1);
    const hiddenProxyMat = new THREE.MeshBasicMaterial({ visible: false });

    disposables.push(
      beaconPedestalGeo,
      beaconCrystalGeo,
      beaconRingGeo,
      beaconHitProxyGeo,
      hiddenProxyMat
    );

    const beaconCoordinates: Array<[number, number]> = [
      [3.65, 7.2],
      [-3.65, -2.5],
      [3.65, -8.2],
      [-3.65, -14.5],
    ];

    const beaconVisuals: Array<{
      crystal: THREE.Mesh;
      ring: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
    }> = [];
    const raycastProxies: THREE.Mesh[] = [];

    beaconCoordinates.forEach(([bx, bz], idx) => {
      const bGroup = new THREE.Group();
      bGroup.position.set(bx, 0, bz);
      scene.add(bGroup);

      const bShadow = new THREE.Mesh(contactShadowGeo, shadowMat);
      bShadow.scale.setScalar(0.55);
      bShadow.position.y = 0.031;
      bGroup.add(bShadow);

      const pedestal = new THREE.Mesh(beaconPedestalGeo, concreteMat);
      pedestal.position.y = 0.325;
      bGroup.add(pedestal);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: idx % 2 === 0 ? 0x0022ff : 0xe11d48,
        emissive: idx % 2 === 0 ? 0x0022ff : 0xe11d48,
        emissiveIntensity: 0.65,
        roughness: 0.18,
        metalness: 0.55,
      });
      disposables.push(crystalMat);

      const crystal = new THREE.Mesh(beaconCrystalGeo, crystalMat);
      crystal.position.y = 1.25;
      bGroup.add(crystal);

      const ring = new THREE.Mesh(beaconRingGeo, liquidChromeMat);
      ring.position.y = 1.25;
      bGroup.add(ring);

      const hitProxy = new THREE.Mesh(beaconHitProxyGeo, hiddenProxyMat);
      hitProxy.position.y = 1.1;
      hitProxy.layers.set(1);
      hitProxy.userData.beaconIndex = idx;
      bGroup.add(hitProxy);

      beaconVisuals.push({ crystal, ring, mat: crystalMat });
      raycastProxies.push(hitProxy);
    });

    // 8. Central Hero Monument: Seraphim Sanctum + Swirling Liquid-Chrome Ribbons
    const seraphRoot = new THREE.Group();
    seraphRoot.position.set(0, 0, -8);
    scene.add(seraphRoot);

    const plinthShadowGeo = new THREE.CircleGeometry(4.4, 32);
    plinthShadowGeo.rotateX(-Math.PI / 2);
    const plinthShadow = new THREE.Mesh(plinthShadowGeo, shadowMat);
    plinthShadow.position.y = 0.032;
    seraphRoot.add(plinthShadow);

    const plinthBaseGeo = new THREE.CylinderGeometry(2.5, 2.9, 0.45, 8);
    const plinthStepGeo = new THREE.CylinderGeometry(1.55, 1.95, 0.55, 8);
    const plinthPillarGeo = new THREE.CylinderGeometry(0.3, 0.44, 3.8, 8);

    const plinthBase = new THREE.Mesh(plinthBaseGeo, concreteMat);
    plinthBase.position.y = 0.225;
    seraphRoot.add(plinthBase);

    const plinthStep = new THREE.Mesh(plinthStepGeo, cobaltSignMat);
    plinthStep.position.y = 0.725;
    seraphRoot.add(plinthStep);

    const plinthPillar = new THREE.Mesh(plinthPillarGeo, liquidChromeMat);
    plinthPillar.position.y = 2.9;
    seraphRoot.add(plinthPillar);

    const chromeRibbonsGroup = new THREE.Group();
    chromeRibbonsGroup.position.y = 5.4;
    seraphRoot.add(chromeRibbonsGroup);

    for (let r = 0; r < 2; r++) {
      const phase = r * Math.PI;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 24; s++) {
        const t = s / 24;
        const ang = t * Math.PI * 2.6 + phase;
        const radius = 2.1 + Math.sin(t * Math.PI * 2) * 1.35;
        const y = (t - 0.5) * 6.8;
        pts.push(new THREE.Vector3(Math.cos(ang) * radius, y, Math.sin(ang) * radius));
      }
      const ribbonCurve = new THREE.CatmullRomCurve3(pts);
      const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 44, 0.095, 10, false);
      disposables.push(ribbonGeo);
      const ribbonMesh = new THREE.Mesh(ribbonGeo, liquidChromeMat);
      chromeRibbonsGroup.add(ribbonMesh);
    }

    const seraphAerial = new THREE.Group();
    seraphAerial.position.y = 8.5;
    seraphRoot.add(seraphAerial);

    const outerHaloGeo = new THREE.TorusGeometry(2.95, 0.08, 16, 64);
    const innerHaloGeo = new THREE.TorusGeometry(2.0, 0.07, 16, 48);
    const crimsonRingGeo = new THREE.TorusGeometry(1.28, 0.045, 12, 48);
    const coreStarGeo = new THREE.OctahedronGeometry(0.66, 0);
    const eyeBeadGeo = new THREE.SphereGeometry(0.22, 16, 16);

    const outerHalo = new THREE.Mesh(outerHaloGeo, liquidChromeMat);
    seraphAerial.add(outerHalo);

    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const bead = new THREE.Mesh(eyeBeadGeo, ocularBeadMat);
      bead.position.set(Math.cos(angle) * 2.95, Math.sin(angle) * 2.95, 0);
      bead.rotation.y = -Math.PI / 2;
      outerHalo.add(bead);
    }

    const innerHalo = new THREE.Mesh(innerHaloGeo, cobaltSignMat);
    seraphAerial.add(innerHalo);

    const crimsonRing = new THREE.Mesh(crimsonRingGeo, crimsonCoreMat);
    seraphAerial.add(crimsonRing);

    const coreStar = new THREE.Mesh(coreStarGeo, crimsonCoreMat);
    seraphAerial.add(coreStar);

    // Procedural Beveled Feather-Blade Wing Geometry (6 Articulated Wings)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(1.7, 0.9, 4.0, 0.48);
    wingShape.lineTo(3.25, -0.05);
    wingShape.lineTo(3.7, -0.36);
    wingShape.lineTo(2.5, -0.58);
    wingShape.quadraticCurveTo(1.15, -0.68, 0, -0.26);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.085,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });

    const wingPivots: Array<{
      group: THREE.Group;
      baseZ: number;
      side: number;
      tier: number;
    }> = [];
    const tierAngles = [0.6, 0.03, -0.55];

    tierAngles.forEach((baseAngle, tierIdx) => {
      [-1, 1].forEach((side) => {
        const pivot = new THREE.Group();
        const mesh = new THREE.Mesh(
          wingGeo,
          tierIdx === 1 ? cobaltSignMat : liquidChromeMat
        );
        mesh.castShadow = !isSoftwareGl;
        if (side === -1) {
          mesh.scale.x = -1;
        }
        mesh.position.x = side * 1.18;
        pivot.add(mesh);
        pivot.rotation.z = side * baseAngle;
        pivot.position.z = -0.18 * tierIdx;
        seraphAerial.add(pivot);
        wingPivots.push({ group: pivot, baseZ: side * baseAngle, side, tier: tierIdx });
      });
    });

    disposables.push(
      plinthShadowGeo,
      plinthBaseGeo,
      plinthStepGeo,
      plinthPillarGeo,
      outerHaloGeo,
      innerHaloGeo,
      crimsonRingGeo,
      coreStarGeo,
      eyeBeadGeo,
      wingGeo
    );

    // 9. InstancedMesh #1: 36 Road Reflector Bollards along Avenue
    const bollardCount = 36;
    const bollardGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.65, 10);
    const bollardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.5,
    });
    const bollards = new THREE.InstancedMesh(bollardGeo, bollardMat, bollardCount);

    for (let i = 0; i < bollardCount; i++) {
      const side = i % 2 === 0 ? -4.45 : 4.45;
      const row = Math.floor(i / 2);
      const z = 18 - row * 3.2;
      const scaleVar = 0.9 + ((i * 7) % 20) * 0.01;
      _dummyPos.set(side, 0.325 * scaleVar, z);
      _dummyQuat.identity();
      _dummyScale.set(1, scaleVar, 1);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      bollards.setMatrixAt(i, _dummyMat);

      _dummyColor.setHex(row % 3 === 0 ? 0xe11d48 : 0x0022ff);
      bollards.setColorAt(i, _dummyColor);
    }
    bollards.instanceMatrix.needsUpdate = true;
    if (bollards.instanceColor) bollards.instanceColor.needsUpdate = true;
    bollards.computeBoundingSphere();
    scene.add(bollards);

    // 10. InstancedMesh #2: 48 Suspended Chrome & Starlight Motes in the Canopy
    const moteCount = 48;
    const moteGeo = new THREE.OctahedronGeometry(0.09, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.55,
      roughness: 0.15,
      metalness: 0.85,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);

    for (let i = 0; i < moteCount; i++) {
      const angle = i * 2.39996;
      const radius = 3.2 + (i % 9) * 1.45;
      const mx = Math.cos(angle) * radius;
      const mz = -6 + Math.sin(angle) * (radius * 1.4);
      const my = 2.6 + ((i * 17) % 100) * 0.095;
      const sc = 0.75 + (i % 5) * 0.14;
      _dummyPos.set(mx, my, mz);
      _dummyQuat.setFromEuler(new THREE.Euler(i * 0.4, i * 0.7, 0));
      _dummyScale.setScalar(sc);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      motes.setMatrixAt(i, _dummyMat);

      _dummyColor.setHex(i % 5 === 0 ? 0xe11d48 : i % 2 === 0 ? 0x60a5fa : 0xffffff);
      motes.setColorAt(i, _dummyColor);
    }
    motes.instanceMatrix.needsUpdate = true;
    if (motes.instanceColor) motes.instanceColor.needsUpdate = true;
    motes.computeBoundingSphere();
    scene.add(motes);

    disposables.push(bollardGeo, bollardMat, moteGeo, moteMat);

    // 11. Dedicated Layer-1 Raycasting for Entity Beacons (Throttled Hover + Click)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let lastHoverCheck = 0;
    let pointerDownXY = { x: 0, y: 0 };

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 75) return;
      lastHoverCheck = now;

      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(raycastProxies, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.beaconIndex as number;
        renderer.domElement.style.cursor = 'pointer';
        setHoveredBeaconIndex((prev) => (prev === idx ? prev : idx));
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredBeaconIndex((prev) => (prev === null ? prev : null));
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownXY = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
      if (dist > 6) return;
      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(raycastProxies, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.beaconIndex as number;
        const targetEntity = entitiesRef.current[idx];
        if (targetEntity) {
          setSelectedBeaconIndex(idx);
          onCloseRef.current();
          onSelectEntityRef.current(targetEntity);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // 12. 3-Mode Theme Switcher Hook
    const applySceneTheme = (mode: RealityTheme) => {
      const isNight = mode === 'midnight';
      const isRiso = mode === 'risograph';
      const skyHex = isNight ? 0x050919 : isRiso ? 0xf5f1e6 : 0xeef4ff;
      scene.background = new THREE.Color(skyHex);
      scene.fog = new THREE.FogExp2(skyHex, isNight ? 0.024 : isRiso ? 0.015 : 0.017);
      outerTerrainMat.color.setHex(isNight ? 0x060b19 : isRiso ? 0xefeae0 : 0xf1f5f9);
      roadMat.map = isNight ? nightRoadTex : isRiso ? risoRoadTex : dayRoadTex;
      roadMat.needsUpdate = true;
      keyLight.intensity = isNight ? 1.15 : isRiso ? 2.35 : 2.25;
      hemiLight.intensity = isNight ? 0.68 : 1.22;
      crimsonCoreMat.emissiveIntensity = isNight ? 1.45 : 0.78;
      streetLampGlowMat.emissiveIntensity = isNight ? 2.1 : 0.85;
      shrinePointLight.intensity = isNight ? 2.8 : 1.5;
    };
    themeUpdaterRef.current = applySceneTheme;
    applySceneTheme(sceneTheme);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 13. Keyboard Exploration State (WASD / Arrow Keys)
    const heldKeys: Record<string, boolean> = {};

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        onCloseRef.current();
      } else {
        heldKeys[e.code] = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      heldKeys[e.code] = false;
    };

    // 14. Software-WebGL Safe Render Loop (afterDraw on SwiftShader, rAF on GPU)
    const clock = new THREE.Clock();
    let frameId = 0;
    let unmounted = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (unmounted) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (unmounted) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const speed = wingSpeedRef.current;

      outerHalo.rotation.z = elapsed * 0.22 * speed;
      innerHalo.rotation.y = elapsed * 0.48 * speed;
      innerHalo.rotation.x = Math.sin(elapsed * 0.5) * 0.35;
      crimsonRing.rotation.x = -elapsed * 0.65 * speed;
      coreStar.rotation.y = elapsed * 0.9 * speed;
      coreStar.rotation.z = elapsed * 0.4 * speed;
      chromeRibbonsGroup.rotation.y = -elapsed * 0.18 * speed;
      seraphAerial.position.y = 8.5 + Math.sin(elapsed * 1.3) * 0.22;
      motes.position.y = Math.sin(elapsed * 0.75) * 0.18;

      for (let i = 0; i < beaconVisuals.length; i++) {
        const bv = beaconVisuals[i];
        bv.crystal.rotation.y = elapsed * 0.85 + i;
        bv.crystal.position.y = 1.25 + Math.sin(elapsed * 2.0 + i) * 0.08;
        bv.ring.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 1.1 + i) * 0.25;
        bv.ring.rotation.y = -elapsed * 0.65;
      }

      for (let i = 0; i < wingPivots.length; i++) {
        const w = wingPivots[i];
        const wave = Math.sin(elapsed * 1.8 * speed - w.tier * 0.55) * 0.14;
        w.group.rotation.z = w.baseZ + w.side * wave;
        w.group.rotation.y = w.side * Math.cos(elapsed * 1.4 * speed + w.tier) * 0.1;
      }

      // WASD / Arrow Horizontal Exploration
      const moveForward =
        (heldKeys['KeyW'] || heldKeys['ArrowUp'] ? 1 : 0) -
        (heldKeys['KeyS'] || heldKeys['ArrowDown'] ? 1 : 0);
      const moveRight =
        (heldKeys['KeyD'] || heldKeys['ArrowRight'] ? 1 : 0) -
        (heldKeys['KeyA'] || heldKeys['ArrowLeft'] ? 1 : 0);

      if (moveForward !== 0 || moveRight !== 0) {
        presetRef.current.active = false;
        camera.getWorldDirection(_forwardVec);
        _forwardVec.y = 0;
        if (_forwardVec.lengthSq() > 0.0001) _forwardVec.normalize();
        _rightVec.crossVectors(_forwardVec, camera.up).normalize();

        _moveDelta
          .set(0, 0, 0)
          .addScaledVector(_forwardVec, moveForward)
          .addScaledVector(_rightVec, moveRight)
          .normalize()
          .multiplyScalar(9.5 * dt);

        camera.position.add(_moveDelta);
        controls.target.add(_moveDelta);
      } else if (presetRef.current.active) {
        const targetCfg = CAMERA_PRESETS[presetRef.current.key];
        _targetPos.set(...targetCfg.pos);
        _targetLook.set(...targetCfg.target);
        const alpha = 1 - Math.exp(-4.5 * dt);
        camera.position.lerp(_targetPos, alpha);
        controls.target.lerp(_targetLook, alpha);
        if (
          camera.position.distanceTo(_targetPos) < 0.06 &&
          controls.target.distanceTo(_targetLook) < 0.06
        ) {
          presetRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      unmounted = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      themeUpdaterRef.current = null;
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const cycleSceneTheme = () => {
    const idx = NEXT_THEME_ORDER.indexOf(sceneTheme);
    setSceneTheme(NEXT_THEME_ORDER[(idx + 1) % NEXT_THEME_ORDER.length]);
  };

  const beaconEntities = entities.slice(0, 4);
  const activeInspectEntity =
    (hoveredBeaconIndex !== null ? beaconEntities[hoveredBeaconIndex] : null) ||
    beaconEntities[selectedBeaconIndex] ||
    entities[0];

  return (
    <div
      className="fixed inset-0 z-50 w-screen h-screen overflow-hidden bg-[#050919]"
      role="dialog"
      aria-modal="true"
      aria-label="Cõi Điện Trụ 3D và Đình Lưu Số 0"
      data-state="dreamscape-3d-active"
    >
      <div
        ref={canvasMountRef}
        data-testid="dreamscape-webgl-canvas"
        className="w-full h-full"
      />

      {/* Minimal Top Bar Spec Badge & Exit Button (Zero Center Occlusion, Solid Surface) */}
      <div className="pointer-events-none fixed top-4 left-4 right-4 z-10 flex items-start justify-between gap-4">
        <div className="pointer-events-auto px-3.5 py-2 bg-white dark:bg-[#070B19] border-2 border-[#070B19] dark:border-[#60A5FA] shadow-[4px_4px_0px_#0022FF]">
          <div className="font-pixel text-sm sm:text-base font-bold text-[#070B19] dark:text-white">
            CÕI ĐIỆN TRỤ 3D · ĐÌNH LƯU SỐ 0 &amp; THÁNH ĐƯỜNG CHÍ THIÊN
          </div>
          <div className="font-tech text-[11px] text-slate-600 dark:text-slate-400">
            WASD / Mũi tên dạo bước · Kéo chuột xoay góc nhìn · Nhấp Cột Tín Hiệu mở hồ sơ · [H] ẩn bảng
          </div>
          {hoveredBeaconIndex !== null && beaconEntities[hoveredBeaconIndex] && (
            <div className="mt-1 font-tech text-[11px] font-bold text-[#0022FF] dark:text-[#60A5FA]">
              Tín hiệu đang trỏ: {beaconEntities[hoveredBeaconIndex].id} ·{' '}
              {beaconEntities[hoveredBeaconIndex].name} (Nhấp để mở hồ sơ)
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto px-3.5 py-2 bg-[#E11D48] text-white font-sans text-xs font-bold border-2 border-[#070B19] dark:border-white shadow-[4px_4px_0px_#070B19] hover:opacity-95 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <span>Rời Cõi 3D</span>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Solid Surface, Zero Backdrop-Blur over WebGL) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-10 flex justify-center px-3">
        <div
          className="pointer-events-auto w-full max-w-[1020px] transition-transform duration-200"
          style={{
            transform: dockCollapsed ? 'translateY(calc(100% - 34px))' : 'translateY(0)',
          }}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((prev) => !prev)}
              className="px-3.5 py-1 bg-[#070B19] text-white border-2 border-b-0 border-[#60A5FA] font-sans text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {dockCollapsed ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>{dockCollapsed ? 'Mở Bảng Điều Khiển' : 'Thu Gọn Điều Khiển'}</span>
            </button>
          </div>

          <div className="p-3.5 bg-white dark:bg-[#080E22] border-2 border-[#070B19] dark:border-[#60A5FA] shadow-[6px_6px_0px_#0022FF] flex flex-wrap items-center justify-between gap-3">
            {/* 4 Camera View Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#0022FF] dark:text-[#60A5FA] shrink-0" />
              {(['avenue', 'busstop', 'halo', 'canopy'] as CameraPresetKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectPreset(key)}
                  className={`px-2.5 py-1.5 font-sans text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                    preset === key
                      ? 'bg-[#0022FF] text-white border-[#070B19]'
                      : 'bg-[#F8FAFC] dark:bg-[#0D1633] text-[#070B19] dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-[#0022FF]'
                  }`}
                >
                  {CAMERA_PRESETS[key].label}
                </button>
              ))}
            </div>

            {/* Wing Kinematics Slider */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="wing-speed-range"
                className="font-tech text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums"
              >
                Nhịp Cánh: {wingSpeed.toFixed(1)}x
              </label>
              <input
                id="wing-speed-range"
                type="range"
                min="0"
                max="2.5"
                step="0.1"
                value={wingSpeed}
                onChange={(e) => setWingSpeed(parseFloat(e.target.value))}
                className="w-20 sm:w-24 accent-[#0022FF]"
              />
            </div>

            {/* 3-Theme Atmosphere Switch + Entity Beacon Selector & Quick Jump */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={cycleSceneTheme}
                className="px-2.5 py-1.5 bg-[#070B19] dark:bg-[#1E3A8A] text-white font-sans text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Palette className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>{THEME_DISPLAY_LABEL[sceneTheme]}</span>
              </button>

              {beaconEntities.length > 0 && (
                <select
                  aria-label="Chọn tín hiệu thực thể trong cõi 3D"
                  value={selectedBeaconIndex}
                  onChange={(e) => setSelectedBeaconIndex(Number(e.target.value))}
                  className="px-2 py-1.5 bg-[#F8FAFC] dark:bg-[#0D1633] text-[#070B19] dark:text-slate-100 border border-slate-300 dark:border-slate-700 font-tech text-xs"
                >
                  {beaconEntities.map((ent, idx) => (
                    <option key={ent.id} value={idx}>
                      {ent.id} · {ent.name}
                    </option>
                  ))}
                </select>
              )}

              {activeInspectEntity && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectEntity(activeInspectEntity);
                  }}
                  className="px-3 py-1.5 bg-[#0022FF] text-white font-sans text-xs font-bold hover:bg-[#0047AB] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Mở {activeInspectEntity.id}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
