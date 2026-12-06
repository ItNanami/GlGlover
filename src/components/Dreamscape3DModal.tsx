import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Eye,
  Navigation,
  Palette,
  Radio,
  TrafficCone,
  X,
} from 'lucide-react';
import type { Entity, RealityTheme } from '../types';
import {
  AVENUE_HALF_WIDTH,
  CAMERA_PRESETS,
  INTERSECTION_HALF_SIZE,
  TRAFFIC_MODE_LABELS,
  TRAFFIC_MODE_ORDER,
  clampExplorePosition,
  computeBeaconFlyToTarget,
  computeBeaconPlacements,
  computeTrafficSignalState,
  describeIntersectionSector,
  generateBlackCitySkyline,
  type CameraPresetKey,
  type TrafficSignalMode,
} from '../utils/dreamscape3dLogic';
import {
  createBusStopSignTexture,
  createContactShadowTexture,
  createIntersectionCenterTexture,
  createOcularBeadTexture,
  createPayphoneHeaderTexture,
  createPedestrianTriangleSignTexture,
  createProceduralConcreteBumpTexture,
  createRoadSurfaceTexture,
  createSidewalkTexture,
  createStreetNameplateTexture,
  createTrafficArrowSignTexture,
  createVendingFrontTexture,
} from '../utils/dreamscape3dTextures';
import {
  buildBlackCitySkylineInstanced,
  buildPayphoneCorner,
  buildStreetGuardrailSection,
  buildTrafficSignalGantry,
  type DreamscapeMaterials,
  type TrafficSignalLamps,
} from '../utils/dreamscape3dBuilders';

interface Dreamscape3DModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTheme: RealityTheme;
  entities: Entity[];
  onSelectEntity: (entity: Entity) => void;
}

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
const _dummyEuler = new THREE.Euler();

const NEXT_THEME_ORDER: RealityTheme[] = ['daylight', 'risograph', 'midnight'];
const THEME_DISPLAY_LABEL: Record<RealityTheme, string> = {
  daylight: 'Bạch Nhật Klein',
  risograph: 'Bản Khắc Lam',
  midnight: 'Chạng Vạng Nhiễu',
};

const CAMERA_PRESET_KEYS: CameraPresetKey[] = [
  'intersection',
  'street',
  'busstop',
  'payphone',
  'aerial',
];

export const Dreamscape3DModal: React.FC<Dreamscape3DModalProps> = ({
  isOpen,
  onClose,
  initialTheme,
  entities,
  onSelectEntity,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [sceneTheme, setSceneTheme] = useState<RealityTheme>(initialTheme);
  const [preset, setPreset] = useState<CameraPresetKey>('intersection');
  const [wingSpeed, setWingSpeed] = useState<number>(1.0);
  const [trafficMode, setTrafficMode] = useState<TrafficSignalMode>('auto');
  const [rainEnabled, setRainEnabled] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [selectedBeaconIndex, setSelectedBeaconIndex] = useState<number>(0);
  const [hoveredBeaconIndex, setHoveredBeaconIndex] = useState<number | null>(null);
  const [currentSector, setCurrentSector] = useState<string>('Tâm Ngã Tư · Vạch Chéo 04:44');
  const [trafficPhaseLabel, setTrafficPhaseLabel] = useState<string>(
    'TRỤC BẮC-NAM THÔNG · ĐÔNG-TÂY DỪNG'
  );

  const cameraFlightRef = useRef<{
    active: boolean;
    pos: [number, number, number];
    target: [number, number, number];
  }>({
    active: false,
    pos: CAMERA_PRESETS.intersection.pos,
    target: CAMERA_PRESETS.intersection.target,
  });

  const wingSpeedRef = useRef<number>(1.0);
  const trafficModeRef = useRef<TrafficSignalMode>('auto');
  const rainEnabledRef = useRef<boolean>(false);
  const pulseTriggerRef = useRef<(() => void) | null>(null);
  const themeUpdaterRef = useRef<((theme: RealityTheme) => void) | null>(null);
  const entitiesRef = useRef<Entity[]>(entities);
  const onSelectEntityRef = useRef(onSelectEntity);
  const onCloseRef = useRef(onClose);

  const beaconPlacements = computeBeaconPlacements(Math.max(4, Math.min(8, entities.length || 4)));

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
    trafficModeRef.current = trafficMode;
  }, [trafficMode]);

  useEffect(() => {
    rainEnabledRef.current = rainEnabled;
  }, [rainEnabled]);

  useEffect(() => {
    if (themeUpdaterRef.current) {
      themeUpdaterRef.current(sceneTheme);
    }
  }, [sceneTheme]);

  const handleSelectPreset = (nextPreset: CameraPresetKey) => {
    setPreset(nextPreset);
    cameraFlightRef.current = {
      active: true,
      pos: CAMERA_PRESETS[nextPreset].pos,
      target: CAMERA_PRESETS[nextPreset].target,
    };
  };

  const handleFlyToBeacon = (beaconIdx: number) => {
    const placement = beaconPlacements[beaconIdx];
    if (!placement) return;
    setSelectedBeaconIndex(beaconIdx);
    const flight = computeBeaconFlyToTarget(placement);
    cameraFlightRef.current = {
      active: true,
      pos: flight.pos,
      target: flight.target,
    };
  };

  const handleCycleTrafficMode = () => {
    const idx = TRAFFIC_MODE_ORDER.indexOf(trafficMode);
    setTrafficMode(TRAFFIC_MODE_ORDER[(idx + 1) % TRAFFIC_MODE_ORDER.length]);
  };

  const handleEmitPulse = () => {
    pulseTriggerRef.current?.();
  };

  useEffect(() => {
    if (!isOpen) return;
    const container = canvasMountRef.current;
    if (!container) return;

    // 1. Software WebGL Guard (detect SwiftShader / llvmpipe from GPU renderer string)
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
    renderer.toneMappingExposure = 1.06;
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

    // Studio PBR Reflections via RoomEnvironment + PMREMGenerator
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.035).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      54,
      (container.clientWidth || window.innerWidth) /
        (container.clientHeight || window.innerHeight),
      0.1,
      340
    );
    camera.position.set(...CAMERA_PRESETS.intersection.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.intersection.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.488;
    controls.minDistance = 2.8;
    controls.maxDistance = 84;
    controls.update();

    const onControlStart = () => {
      cameraFlightRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // 2. Balanced Warm/Cool Studio Lighting Rig (Tight shadow frustum covering intersection)
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.18);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(22, 34, 24);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 96;
    keyLight.shadow.camera.left = -32;
    keyLight.shadow.camera.right = 32;
    keyLight.shadow.camera.top = 32;
    keyLight.shadow.camera.bottom = -32;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x2563eb, 1.4);
    rimLight.position.set(-22, 18, -24);
    scene.add(rimLight);

    // Corner Landmark Accent Point Lights (non-shadow casting for crisp 60fps)
    const busStopLight = new THREE.PointLight(0x60a5fa, 1.9, 13, 1.6);
    busStopLight.position.set(-12.2, 2.6, -12.6);
    scene.add(busStopLight);

    const payphoneLight = new THREE.PointLight(0x34d399, 1.8, 12, 1.6);
    payphoneLight.position.set(13.2, 2.5, -12.6);
    scene.add(payphoneLight);

    // 3. Procedural Textures & Calibrated PBR Materials
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const concreteBump = createProceduralConcreteBumpTexture(maxAniso);

    const dayCenterTex = createIntersectionCenterTexture(maxAniso, 'daylight');
    const risoCenterTex = createIntersectionCenterTexture(maxAniso, 'risograph');
    const nightCenterTex = createIntersectionCenterTexture(maxAniso, 'midnight');

    const dayRoadTex = createRoadSurfaceTexture(maxAniso, 'daylight');
    const risoRoadTex = createRoadSurfaceTexture(maxAniso, 'risograph');
    const nightRoadTex = createRoadSurfaceTexture(maxAniso, 'midnight');

    const daySidewalkTex = createSidewalkTexture(maxAniso, 'daylight');
    const risoSidewalkTex = createSidewalkTexture(maxAniso, 'risograph');
    const nightSidewalkTex = createSidewalkTexture(maxAniso, 'midnight');

    const signTex = createTrafficArrowSignTexture(maxAniso);
    const pedTriangleTex = createPedestrianTriangleSignTexture(maxAniso);
    const busStopSignTex = createBusStopSignTexture(maxAniso);
    const vendingFrontTex = createVendingFrontTexture(maxAniso);
    const ocularBeadTex = createOcularBeadTexture(maxAniso);
    const streetNameplateTex = createStreetNameplateTexture(
      maxAniso,
      'NGÃ TƯ ĐIỆN TRỤ 07',
      '第7電柱交差点 · 04:44'
    );
    const payphoneHeaderTex = createPayphoneHeaderTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    const disposables: Array<{ dispose: () => void }> = [
      envTexture,
      concreteBump,
      dayCenterTex,
      risoCenterTex,
      nightCenterTex,
      dayRoadTex,
      risoRoadTex,
      nightRoadTex,
      daySidewalkTex,
      risoSidewalkTex,
      nightSidewalkTex,
      signTex,
      pedTriangleTex,
      busStopSignTex,
      vendingFrontTex,
      ocularBeadTex,
      streetNameplateTex,
      payphoneHeaderTex,
      shadowTex,
    ];

    const mats: DreamscapeMaterials = {
      concreteMat: new THREE.MeshStandardMaterial({
        color: 0xdbe4f0,
        roughness: 0.85,
        metalness: 0.06,
        bumpMap: concreteBump,
        bumpScale: 0.03,
      }),
      galvanizedSteelMat: new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.28,
        metalness: 0.88,
      }),
      liquidChromeMat: new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.07,
        metalness: 0.98,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      }),
      shelterGlassMat: new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        roughness: 0.1,
        metalness: 0.05,
        transmission: isSoftwareGl ? 0 : 0.72,
        transparent: true,
        opacity: isSoftwareGl ? 0.36 : 0.9,
        depthWrite: false,
        clearcoat: 1.0,
      }),
      warmWoodMat: new THREE.MeshStandardMaterial({
        color: 0x9a6b4c,
        roughness: 0.68,
        metalness: 0.05,
      }),
      cobaltSignMat: new THREE.MeshStandardMaterial({
        color: 0x0022ff,
        roughness: 0.34,
        metalness: 0.26,
      }),
      ceramicInsulatorMat: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.14,
        metalness: 0.1,
      }),
      streetLampGlowMat: new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde68a,
        emissiveIntensity: 1.15,
        roughness: 0.2,
        metalness: 0.1,
      }),
      crimsonCoreMat: new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        emissive: 0xe11d48,
        emissiveIntensity: 0.82,
        roughness: 0.22,
        metalness: 0.42,
      }),
      ocularBeadMat: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: ocularBeadTex,
        roughness: 0.2,
        metalness: 0.12,
      }),
      cableMat: new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.62,
        metalness: 0.22,
      }),
      shadowMat: new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
      }),
      arrowSignFaceMat: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: signTex,
        roughness: 0.28,
        metalness: 0.15,
      }),
      busStopSignFaceMat: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: busStopSignTex,
        roughness: 0.28,
        metalness: 0.15,
      }),
      vendingFrontMat: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: vendingFrontTex,
        emissive: 0x38bdf8,
        emissiveMap: vendingFrontTex,
        emissiveIntensity: 0.4,
        roughness: 0.24,
        metalness: 0.2,
      }),
      vendingChassisMat: new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.32,
        metalness: 0.35,
      }),
      pedTriangleSignMat: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pedTriangleTex,
        transparent: true,
        alphaTest: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.3,
        metalness: 0.15,
      }),
      streetNameplateMat: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: streetNameplateTex,
        emissive: 0x1d4ed8,
        emissiveMap: streetNameplateTex,
        emissiveIntensity: 0.28,
        roughness: 0.28,
        metalness: 0.18,
      }),
      payphoneHeaderMat: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: payphoneHeaderTex,
        emissive: 0x10b981,
        emissiveMap: payphoneHeaderTex,
        emissiveIntensity: 0.36,
        roughness: 0.26,
        metalness: 0.14,
      }),
      payphoneGreenMat: new THREE.MeshStandardMaterial({
        color: 0x059669,
        roughness: 0.32,
        metalness: 0.38,
      }),
      mirrorOrangeMat: new THREE.MeshStandardMaterial({
        color: 0xf97316,
        roughness: 0.36,
        metalness: 0.18,
      }),
      signalHousingMat: new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.56,
        metalness: 0.42,
      }),
      guardrailWhiteMat: new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.38,
        metalness: 0.32,
      }),
    };

    Object.values(mats).forEach((m) => disposables.push(m));

    // Active Traffic Signal Lamp Materials (driven dynamically by computeTrafficSignalState)
    const makeLampMat = (hex: number) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.08,
        roughness: 0.2,
        metalness: 0.15,
      });

    const trafficLamps: TrafficSignalLamps = {
      nsRed: makeLampMat(0xef4444),
      nsYellow: makeLampMat(0xf59e0b),
      nsGreen: makeLampMat(0x10b981),
      ewRed: makeLampMat(0xef4444),
      ewYellow: makeLampMat(0xf59e0b),
      ewGreen: makeLampMat(0x10b981),
      pedNsGo: makeLampMat(0x38bdf8),
      pedNsStop: makeLampMat(0xe11d48),
      pedEwGo: makeLampMat(0x38bdf8),
      pedEwStop: makeLampMat(0xe11d48),
    };
    Object.values(trafficLamps).forEach((m) => disposables.push(m));

    // 4. Wide 4-Way Intersection Ground, Scramble Plaza, 4 Cardinal Avenues & 4 Quadrant Sidewalks
    const outerTerrainGeo = new THREE.PlaneGeometry(380, 380);
    const outerTerrainMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.94,
      metalness: 0.02,
    });
    const outerTerrain = new THREE.Mesh(outerTerrainGeo, outerTerrainMat);
    outerTerrain.rotation.x = -Math.PI / 2;
    outerTerrain.position.y = 0;
    outerTerrain.receiveShadow = true;
    scene.add(outerTerrain);

    // Central 21m x 21m Scramble Crossing Plaza (Y = 0.032)
    const centerPlazaGeo = new THREE.PlaneGeometry(
      INTERSECTION_HALF_SIZE * 2,
      INTERSECTION_HALF_SIZE * 2
    );
    const centerPlazaMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: dayCenterTex,
      roughness: 0.72,
      metalness: 0.08,
    });
    const centerPlaza = new THREE.Mesh(centerPlazaGeo, centerPlazaMat);
    centerPlaza.rotation.x = -Math.PI / 2;
    centerPlaza.position.set(0, 0.032, 0);
    centerPlaza.receiveShadow = true;
    scene.add(centerPlaza);

    // 4 Cardinal Avenue Arms extending North, South, East, West (Y = 0.025)
    const armLength = 68;
    const armGeo = new THREE.PlaneGeometry(AVENUE_HALF_WIDTH * 2, armLength);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: dayRoadTex,
      roughness: 0.72,
      metalness: 0.08,
    });

    const armOffset = INTERSECTION_HALF_SIZE + armLength / 2;
    const armConfigs: Array<{ x: number; z: number; rotZ: number }> = [
      { x: 0, z: -armOffset, rotZ: 0 }, // North
      { x: 0, z: armOffset, rotZ: Math.PI }, // South
      { x: armOffset, z: 0, rotZ: -Math.PI / 2 }, // East
      { x: -armOffset, z: 0, rotZ: Math.PI / 2 }, // West
    ];
    armConfigs.forEach(({ x, z, rotZ }) => {
      const armMesh = new THREE.Mesh(armGeo, roadMat);
      armMesh.rotation.x = -Math.PI / 2;
      armMesh.rotation.z = rotZ;
      armMesh.position.set(x, 0.025, z);
      armMesh.receiveShadow = true;
      scene.add(armMesh);
    });

    // 4 Raised Concrete Quadrant Sidewalk Decks (NW, NE, SW, SE)
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: daySidewalkTex,
      roughness: 0.84,
      metalness: 0.04,
    });
    const sidewalkCurbMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.8,
      metalness: 0.1,
    });
    const quadDeckSize = 68;
    const quadDeckGeo = new THREE.BoxGeometry(quadDeckSize, 0.16, quadDeckSize);
    const quadCenterDist = INTERSECTION_HALF_SIZE + quadDeckSize / 2;
    const quadSigns: Array<[number, number]> = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    quadSigns.forEach(([sx, sz]) => {
      const deck = new THREE.Mesh(quadDeckGeo, [
        sidewalkCurbMat,
        sidewalkCurbMat,
        sidewalkMat,
        sidewalkCurbMat,
        sidewalkCurbMat,
        sidewalkCurbMat,
      ]);
      deck.position.set(sx * quadCenterDist, 0.08, sz * quadCenterDist);
      deck.receiveShadow = true;
      scene.add(deck);
    });

    disposables.push(
      outerTerrainGeo,
      outerTerrainMat,
      centerPlazaGeo,
      centerPlazaMat,
      armGeo,
      roadMat,
      sidewalkMat,
      sidewalkCurbMat,
      quadDeckGeo
    );

    // 5. Surrounding Unlit Black Background City Skyline ("Tòa đen, không có ánh sáng")
    const skylineSpecs = generateBlackCitySkyline(44407);
    const blackCity = buildBlackCitySkylineInstanced(skylineSpecs, disposables);
    scene.add(blackCity.group);

    // 6. Composite 4-Way Traffic Signal Gantries on all 4 Intersection Corners
    const contactShadowGeo = new THREE.CircleGeometry(1.4, 24);
    contactShadowGeo.rotateX(-Math.PI / 2);

    const signalSharedGeos = {
      contactShadowGeo,
      poleGeo: new THREE.CylinderGeometry(0.11, 0.15, 7.1, 14),
      baseFlangeGeo: new THREE.CylinderGeometry(0.32, 0.38, 0.24, 12),
      boomArmGeo: new THREE.CylinderGeometry(0.065, 0.085, 4.7, 10),
      housingGeo: new THREE.BoxGeometry(1.62, 0.56, 0.34),
      visorGeo: new THREE.CylinderGeometry(0.17, 0.17, 0.22, 14, 1, true, 0, Math.PI),
      lensGeo: new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16),
      nameplateGeo: new THREE.BoxGeometry(1.78, 0.44, 0.08),
      pedBoxGeo: new THREE.BoxGeometry(0.36, 0.78, 0.26),
      pedLensGeo: new THREE.BoxGeometry(0.24, 0.24, 0.04),
    };
    Object.values(signalSharedGeos).forEach((g) => disposables.push(g));

    const gantryPlacements: Array<{
      x: number;
      z: number;
      rotY: number;
      axis: 'NS' | 'EW';
    }> = [
      { x: -10.8, z: -10.8, rotY: 0, axis: 'NS' }, // NW corner boom reaches East over North crosswalk
      { x: 10.8, z: -10.8, rotY: -Math.PI / 2, axis: 'EW' }, // NE corner boom reaches South over East crosswalk
      { x: 10.8, z: 10.8, rotY: Math.PI, axis: 'NS' }, // SE corner boom reaches West over South crosswalk
      { x: -10.8, z: 10.8, rotY: Math.PI / 2, axis: 'EW' }, // SW corner boom reaches North over West crosswalk
    ];
    gantryPlacements.forEach(({ x, z, rotY, axis }) => {
      const gantry = buildTrafficSignalGantry(
        axis,
        mats,
        trafficLamps,
        isSoftwareGl,
        signalSharedGeos
      );
      gantry.position.set(x, 0.16, z);
      gantry.rotation.y = rotY;
      scene.add(gantry);
    });

    // 7. Dense 4-Way Japanese Utility Poles + Overhead Catenary Powerline Web
    const poleGeo = new THREE.CylinderGeometry(0.16, 0.26, 10.8, 16);
    const crossarmGeo = new THREE.BoxGeometry(2.45, 0.11, 0.14);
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
      new THREE.Vector3(1.3, 0.44, 0),
    ]);
    const lampArmGeo = new THREE.TubeGeometry(lampArmCurve, 12, 0.032, 8, false);
    const lampHoodGeo = new THREE.CylinderGeometry(0.12, 0.26, 0.11, 14);
    const lampBulbGeo = new THREE.SphereGeometry(0.11, 12, 12);
    const transformerBodyGeo = new THREE.CylinderGeometry(0.36, 0.34, 1.05, 18);
    const transformerCapGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.09, 18);
    const signDiscGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.05, 24);
    const pedSignPlaneGeo = new THREE.PlaneGeometry(1.12, 1.12);
    const kanjiPlateGeo = new THREE.BoxGeometry(0.24, 1.35, 0.04);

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
      kanjiPlateGeo
    );

    const buildUtilityPoleGroup = (
      hasTransformer: boolean,
      signSide: number,
      includePedTriangle: boolean
    ): THREE.Group => {
      const group = new THREE.Group();

      const shadowDisc = new THREE.Mesh(contactShadowGeo, mats.shadowMat);
      shadowDisc.position.y = 0.025;
      group.add(shadowDisc);

      const trunk = new THREE.Mesh(poleGeo, mats.concreteMat);
      trunk.position.y = 5.4;
      trunk.castShadow = !isSoftwareGl;
      trunk.receiveShadow = true;
      group.add(trunk);

      const upperArm = new THREE.Mesh(crossarmGeo, mats.galvanizedSteelMat);
      upperArm.position.set(0, 9.85, 0);
      group.add(upperArm);

      const lowerArm = new THREE.Mesh(crossarmGeo, mats.galvanizedSteelMat);
      lowerArm.position.set(0, 8.75, 0);
      group.add(lowerArm);

      [-0.95, 0, 0.95].forEach((offsetX) => {
        const ins1 = new THREE.Mesh(insulatorGeo, mats.ceramicInsulatorMat);
        ins1.position.set(offsetX, 9.9, 0);
        group.add(ins1);

        const ins2 = new THREE.Mesh(insulatorGeo, mats.ceramicInsulatorMat);
        ins2.position.set(offsetX, 8.8, 0);
        group.add(ins2);
      });

      const lampGroup = new THREE.Group();
      lampGroup.position.set(0, 6.25, 0);
      if (signSide < 0) lampGroup.scale.x = -1;
      const armMesh = new THREE.Mesh(lampArmGeo, mats.galvanizedSteelMat);
      const hoodMesh = new THREE.Mesh(lampHoodGeo, mats.galvanizedSteelMat);
      hoodMesh.position.set(1.3, 0.43, 0);
      const bulbMesh = new THREE.Mesh(lampBulbGeo, mats.streetLampGlowMat);
      bulbMesh.position.set(1.3, 0.35, 0);
      lampGroup.add(armMesh, hoodMesh, bulbMesh);
      group.add(lampGroup);

      if (hasTransformer) {
        const transBody = new THREE.Mesh(transformerBodyGeo, mats.galvanizedSteelMat);
        transBody.position.set(signSide * 0.52, 7.35, 0);
        transBody.castShadow = !isSoftwareGl;
        group.add(transBody);

        const transCap = new THREE.Mesh(transformerCapGeo, mats.cobaltSignMat);
        transCap.position.set(signSide * 0.52, 7.91, 0);
        group.add(transCap);
      }

      const plate = new THREE.Mesh(kanjiPlateGeo, mats.cobaltSignMat);
      plate.position.set(0, 3.1, 0.23);
      group.add(plate);

      const signMesh = new THREE.Mesh(signDiscGeo, [
        mats.galvanizedSteelMat,
        mats.arrowSignFaceMat,
        mats.arrowSignFaceMat,
      ]);
      signMesh.rotation.x = Math.PI / 2;
      signMesh.position.set(signSide * 0.72, 4.85, 0.14);
      group.add(signMesh);

      if (includePedTriangle) {
        const pedMesh = new THREE.Mesh(pedSignPlaneGeo, mats.pedTriangleSignMat);
        pedMesh.position.set(signSide * 0.72, 3.55, 0.18);
        group.add(pedMesh);
      }

      return group;
    };

    const buildCatenarySpan = (a: THREE.Vector3, b: THREE.Vector3, sag: number) => {
      const mid = new THREE.Vector3(
        (a.x + b.x) / 2,
        (a.y + b.y) / 2 - sag,
        (a.z + b.z) / 2
      );
      const curve = new THREE.CatmullRomCurve3([a, mid, b]);
      const geo = new THREE.TubeGeometry(curve, 14, 0.026, 6, false);
      disposables.push(geo);
      scene.add(new THREE.Mesh(geo, mats.cableMat));
    };

    // Place poles along all 4 avenues (NS and EW)
    const nsZSteps = [-38, -24, -13.2, 13.2, 24, 38];
    const nsLeftTops: THREE.Vector3[] = [];
    const nsRightTops: THREE.Vector3[] = [];
    nsZSteps.forEach((zPos, idx) => {
      const leftPole = buildUtilityPoleGroup(idx % 2 === 0, 1, idx === 2 || idx === 3);
      leftPole.position.set(-8.4, 0.16, zPos);
      scene.add(leftPole);

      const rightPole = buildUtilityPoleGroup(idx % 2 === 1, -1, idx === 1 || idx === 4);
      rightPole.position.set(8.4, 0.16, zPos);
      scene.add(rightPole);

      nsLeftTops.push(new THREE.Vector3(-8.4, 10.15, zPos));
      nsRightTops.push(new THREE.Vector3(8.4, 10.15, zPos));
    });

    const ewXSteps = [-38, -24, -13.2, 13.2, 24, 38];
    const ewNorthTops: THREE.Vector3[] = [];
    const ewSouthTops: THREE.Vector3[] = [];
    ewXSteps.forEach((xPos, idx) => {
      const northPole = buildUtilityPoleGroup(idx % 2 === 1, 1, idx === 2);
      northPole.position.set(xPos, 0.16, -8.4);
      northPole.rotation.y = Math.PI / 2;
      scene.add(northPole);

      const southPole = buildUtilityPoleGroup(idx % 2 === 0, -1, idx === 3);
      southPole.position.set(xPos, 0.16, 8.4);
      southPole.rotation.y = Math.PI / 2;
      scene.add(southPole);

      ewNorthTops.push(new THREE.Vector3(xPos, 10.15, -8.4));
      ewSouthTops.push(new THREE.Vector3(xPos, 10.15, 8.4));
    });

    // Connect catenary wire runs along NS avenues (North side, South side, and across center)
    for (let i = 0; i < nsLeftTops.length - 1; i++) {
      const isCenterSpan = i === 2;
      const sagBase = isCenterSpan ? 1.15 : 0.65;
      [-0.85, 0, 0.85].forEach((offset, k) => {
        buildCatenarySpan(
          nsLeftTops[i].clone().add(new THREE.Vector3(offset, 0, 0)),
          nsLeftTops[i + 1].clone().add(new THREE.Vector3(offset, 0, 0)),
          sagBase + k * 0.14
        );
        buildCatenarySpan(
          nsRightTops[i].clone().add(new THREE.Vector3(offset, 0, 0)),
          nsRightTops[i + 1].clone().add(new THREE.Vector3(offset, 0, 0)),
          sagBase + k * 0.14
        );
      });
    }

    // Connect catenary wire runs along EW avenues (West side, East side, and across center)
    for (let i = 0; i < ewNorthTops.length - 1; i++) {
      const isCenterSpan = i === 2;
      const sagBase = isCenterSpan ? 1.25 : 0.65;
      [-0.85, 0, 0.85].forEach((offset, k) => {
        buildCatenarySpan(
          ewNorthTops[i].clone().add(new THREE.Vector3(0, 0, offset)),
          ewNorthTops[i + 1].clone().add(new THREE.Vector3(0, 0, offset)),
          sagBase + k * 0.14
        );
        buildCatenarySpan(
          ewSouthTops[i].clone().add(new THREE.Vector3(0, 0, offset)),
          ewSouthTops[i + 1].clone().add(new THREE.Vector3(0, 0, offset)),
          sagBase + k * 0.14
        );
      });
    }

    // Dramatic diagonal tension cables crisscrossing high over the 4-way intersection
    buildCatenarySpan(nsLeftTops[2], nsRightTops[3], 1.55);
    buildCatenarySpan(nsRightTops[2], nsLeftTops[3], 1.55);

    // 8. Corner Landmark 1 (NW Corner): Đình Lưu Số 0 (Concrete Bus Stop + 04:44 Vending Shrine)
    const busStopGroup = new THREE.Group();
    busStopGroup.position.set(-13.4, 0.16, -13.6);
    busStopGroup.rotation.y = Math.PI / 4; // Angled gracefully toward the intersection
    scene.add(busStopGroup);

    const shelterShadowGeo = new THREE.CircleGeometry(3.3, 28);
    shelterShadowGeo.rotateX(-Math.PI / 2);
    const shelterShadow = new THREE.Mesh(shelterShadowGeo, mats.shadowMat);
    shelterShadow.position.y = 0.032;
    busStopGroup.add(shelterShadow);

    const curbPlatformGeo = new THREE.BoxGeometry(4.4, 0.14, 1.95);
    const curbPlatform = new THREE.Mesh(curbPlatformGeo, mats.concreteMat);
    curbPlatform.position.set(0, 0.07, 0);
    curbPlatform.receiveShadow = true;
    busStopGroup.add(curbPlatform);

    const shelterPillarGeo = new THREE.CylinderGeometry(0.065, 0.065, 2.45, 12);
    [-1.35, 0.45].forEach((px) => {
      const post = new THREE.Mesh(shelterPillarGeo, mats.galvanizedSteelMat);
      post.position.set(px, 1.36, -0.58);
      post.castShadow = !isSoftwareGl;
      busStopGroup.add(post);
    });

    const rearGlassGeo = new THREE.BoxGeometry(1.72, 1.85, 0.04);
    const rearGlass = new THREE.Mesh(rearGlassGeo, mats.shelterGlassMat);
    rearGlass.position.set(-0.45, 1.32, -0.58);
    rearGlass.renderOrder = 2;
    busStopGroup.add(rearGlass);

    const roofDeckGeo = new THREE.BoxGeometry(2.35, 0.12, 1.55);
    const roofDeck = new THREE.Mesh(roofDeckGeo, mats.concreteMat);
    roofDeck.position.set(-0.45, 2.62, -0.12);
    roofDeck.rotation.x = 0.06;
    roofDeck.castShadow = !isSoftwareGl;
    busStopGroup.add(roofDeck);

    const roofFasciaGeo = new THREE.BoxGeometry(2.39, 0.14, 0.08);
    const roofFascia = new THREE.Mesh(roofFasciaGeo, mats.cobaltSignMat);
    roofFascia.position.set(-0.45, 2.66, 0.65);
    busStopGroup.add(roofFascia);

    const benchSeatGeo = new THREE.BoxGeometry(1.48, 0.07, 0.44);
    const benchBackGeo = new THREE.BoxGeometry(1.48, 0.28, 0.05);
    const benchLegGeo = new THREE.BoxGeometry(0.08, 0.44, 0.36);

    const benchSeat = new THREE.Mesh(benchSeatGeo, mats.warmWoodMat);
    benchSeat.position.set(-0.45, 0.58, -0.25);
    busStopGroup.add(benchSeat);

    const benchBack = new THREE.Mesh(benchBackGeo, mats.warmWoodMat);
    benchBack.position.set(-0.45, 0.85, -0.45);
    busStopGroup.add(benchBack);

    [-1.05, 0.15].forEach((lx) => {
      const leg = new THREE.Mesh(benchLegGeo, mats.galvanizedSteelMat);
      leg.position.set(lx, 0.36, -0.25);
      busStopGroup.add(leg);
    });

    const vendingGeo = new THREE.BoxGeometry(0.96, 1.92, 0.74);
    const vendingMesh = new THREE.Mesh(vendingGeo, [
      mats.vendingChassisMat,
      mats.vendingChassisMat,
      mats.cobaltSignMat,
      mats.vendingChassisMat,
      mats.vendingFrontMat,
      mats.vendingChassisMat,
    ]);
    vendingMesh.position.set(1.32, 1.1, -0.2);
    vendingMesh.castShadow = !isSoftwareGl;
    busStopGroup.add(vendingMesh);

    const stopPoleGeo = new THREE.CylinderGeometry(0.038, 0.045, 2.35, 10);
    const stopSignDiscGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.045, 24);
    const schedulePlateGeo = new THREE.BoxGeometry(0.34, 0.48, 0.035);

    const stopPole = new THREE.Mesh(stopPoleGeo, mats.galvanizedSteelMat);
    stopPole.position.set(-1.82, 1.31, 0.45);
    busStopGroup.add(stopPole);

    const stopDisc = new THREE.Mesh(stopSignDiscGeo, [
      mats.cobaltSignMat,
      mats.busStopSignFaceMat,
      mats.busStopSignFaceMat,
    ]);
    stopDisc.rotation.x = Math.PI / 2;
    stopDisc.position.set(-1.82, 2.52, 0.45);
    busStopGroup.add(stopDisc);

    const schedulePlate = new THREE.Mesh(schedulePlateGeo, mats.vendingChassisMat);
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

    // 9. Corner Landmark 2 (NE Corner): Japanese Public Telephone Booth + Convex Mirror
    const payphoneCorner = buildPayphoneCorner(mats, isSoftwareGl, disposables, contactShadowGeo);
    payphoneCorner.position.set(13.4, 0.16, -13.4);
    payphoneCorner.rotation.y = -Math.PI / 4;
    scene.add(payphoneCorner);

    // 10. Corner Landmarks 3 & 4 (SW & SE Corners): Japanese Pedestrian Guardrails + Twin Vending & Curbside Bench
    const guardrailConfigs: Array<{ x: number; z: number; rotY: number; len: number }> = [
      { x: -10.7, z: 16.5, rotY: Math.PI / 2, len: 7.4 },
      { x: -16.5, z: 10.7, rotY: 0, len: 7.4 },
      { x: 10.7, z: 16.5, rotY: Math.PI / 2, len: 7.4 },
      { x: 16.5, z: 10.7, rotY: 0, len: 7.4 },
      { x: 16.5, z: -10.7, rotY: 0, len: 6.2 },
      { x: -16.5, z: -10.7, rotY: 0, len: 6.2 },
    ];
    guardrailConfigs.forEach(({ x, z, rotY, len }) => {
      const rail = buildStreetGuardrailSection(len, mats, disposables);
      rail.position.set(x, 0.16, z);
      rail.rotation.y = rotY;
      scene.add(rail);
    });

    // SE Corner Twin Illuminated Vending Machine Pair
    const seKioskGroup = new THREE.Group();
    seKioskGroup.position.set(14.2, 0.16, 14.0);
    seKioskGroup.rotation.y = (-3 * Math.PI) / 4;
    const seVend1 = new THREE.Mesh(vendingGeo, [
      mats.vendingChassisMat,
      mats.vendingChassisMat,
      mats.cobaltSignMat,
      mats.vendingChassisMat,
      mats.vendingFrontMat,
      mats.vendingChassisMat,
    ]);
    seVend1.position.set(-0.54, 0.96, 0);
    const seVend2 = seVend1.clone();
    seVend2.position.set(0.54, 0.96, 0);
    seKioskGroup.add(seVend1, seVend2);
    scene.add(seKioskGroup);

    // SW Corner Curbside Rest Bench
    const swBenchGroup = new THREE.Group();
    swBenchGroup.position.set(-14.2, 0.16, 14.2);
    swBenchGroup.rotation.y = (3 * Math.PI) / 4;
    const swSeat = new THREE.Mesh(benchSeatGeo, mats.warmWoodMat);
    swSeat.position.set(0, 0.48, 0);
    const swBack = new THREE.Mesh(benchBackGeo, mats.warmWoodMat);
    swBack.position.set(0, 0.76, -0.2);
    const swLeg1 = new THREE.Mesh(benchLegGeo, mats.galvanizedSteelMat);
    swLeg1.position.set(-0.6, 0.24, 0);
    const swLeg2 = swLeg1.clone();
    swLeg2.position.set(0.6, 0.24, 0);
    swBenchGroup.add(swSeat, swBack, swLeg1, swLeg2);
    scene.add(swBenchGroup);

    // 11. Interactive Entity Signal Beacons across all 4 Quadrants & Avenues (Raycast Layer 1)
    const beaconPedestalGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.68, 8);
    const beaconCrystalGeo = new THREE.OctahedronGeometry(0.34, 0);
    const beaconRingGeo = new THREE.TorusGeometry(0.5, 0.032, 10, 32);
    const beaconHitProxyGeo = new THREE.BoxGeometry(1.3, 2.4, 1.3);
    const hiddenProxyMat = new THREE.MeshBasicMaterial({ visible: false });

    disposables.push(
      beaconPedestalGeo,
      beaconCrystalGeo,
      beaconRingGeo,
      beaconHitProxyGeo,
      hiddenProxyMat
    );

    const activePlacements = computeBeaconPlacements(
      Math.max(4, Math.min(8, entitiesRef.current.length || 4))
    );
    const beaconVisuals: Array<{
      crystal: THREE.Mesh;
      ring: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
    }> = [];
    const raycastProxies: THREE.Mesh[] = [];

    activePlacements.forEach((bp) => {
      const bGroup = new THREE.Group();
      const onSidewalk =
        Math.abs(bp.x) >= INTERSECTION_HALF_SIZE && Math.abs(bp.z) >= INTERSECTION_HALF_SIZE;
      bGroup.position.set(bp.x, onSidewalk ? 0.16 : 0.03, bp.z);
      scene.add(bGroup);

      const bShadow = new THREE.Mesh(contactShadowGeo, mats.shadowMat);
      bShadow.scale.setScalar(0.58);
      bShadow.position.y = 0.025;
      bGroup.add(bShadow);

      const pedestal = new THREE.Mesh(beaconPedestalGeo, mats.concreteMat);
      pedestal.position.y = 0.34;
      bGroup.add(pedestal);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: bp.accentHex,
        emissive: bp.accentHex,
        emissiveIntensity: 0.72,
        roughness: 0.18,
        metalness: 0.55,
      });
      disposables.push(crystalMat);

      const crystal = new THREE.Mesh(beaconCrystalGeo, crystalMat);
      crystal.position.y = 1.32;
      bGroup.add(crystal);

      const ring = new THREE.Mesh(beaconRingGeo, mats.liquidChromeMat);
      ring.position.y = 1.32;
      bGroup.add(ring);

      const hitProxy = new THREE.Mesh(beaconHitProxyGeo, hiddenProxyMat);
      hitProxy.position.y = 1.15;
      hitProxy.layers.set(1);
      hitProxy.userData.beaconIndex = bp.index;
      bGroup.add(hitProxy);

      beaconVisuals.push({ crystal, ring, mat: crystalMat });
      raycastProxies.push(hitProxy);
    });

    // 12. Central Hero Monument: Aerial 6-Winged Seraphim Hovering Over Intersection Center
    const seraphRoot = new THREE.Group();
    seraphRoot.position.set(0, 0, 0);
    scene.add(seraphRoot);

    // Flush metallic central intersection manhole / compass seal beneath the Seraphim
    const centerSealGeo = new THREE.CylinderGeometry(1.35, 1.45, 0.05, 24);
    const centerSeal = new THREE.Mesh(centerSealGeo, mats.liquidChromeMat);
    centerSeal.position.y = 0.04;
    seraphRoot.add(centerSeal);

    const centerSealRingGeo = new THREE.TorusGeometry(1.65, 0.05, 10, 48);
    centerSealRingGeo.rotateX(Math.PI / 2);
    const centerSealRing = new THREE.Mesh(centerSealRingGeo, mats.crimsonCoreMat);
    centerSealRing.position.y = 0.055;
    seraphRoot.add(centerSealRing);

    // Interactive Frequency Shockwave Ring (triggered by "Phát Sóng 04:44" or Spacebar)
    const pulseRingGeo = new THREE.RingGeometry(0.85, 1.12, 64);
    pulseRingGeo.rotateX(-Math.PI / 2);
    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pulseRingMesh = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    pulseRingMesh.position.y = 0.065;
    seraphRoot.add(pulseRingMesh);

    const chromeRibbonsGroup = new THREE.Group();
    chromeRibbonsGroup.position.y = 10.6;
    seraphRoot.add(chromeRibbonsGroup);

    for (let r = 0; r < 2; r++) {
      const phase = r * Math.PI;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 24; s++) {
        const t = s / 24;
        const ang = t * Math.PI * 2.6 + phase;
        const radius = 2.6 + Math.sin(t * Math.PI * 2) * 1.45;
        const y = (t - 0.5) * 6.4;
        pts.push(new THREE.Vector3(Math.cos(ang) * radius, y, Math.sin(ang) * radius));
      }
      const ribbonCurve = new THREE.CatmullRomCurve3(pts);
      const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 44, 0.1, 10, false);
      disposables.push(ribbonGeo);
      chromeRibbonsGroup.add(new THREE.Mesh(ribbonGeo, mats.liquidChromeMat));
    }

    const seraphAerial = new THREE.Group();
    seraphAerial.position.y = 11.4;
    seraphRoot.add(seraphAerial);

    const outerHaloGeo = new THREE.TorusGeometry(3.25, 0.085, 16, 64);
    const innerHaloGeo = new THREE.TorusGeometry(2.2, 0.075, 16, 48);
    const crimsonRingGeo = new THREE.TorusGeometry(1.38, 0.05, 12, 48);
    const coreStarGeo = new THREE.OctahedronGeometry(0.74, 0);
    const eyeBeadGeo = new THREE.SphereGeometry(0.24, 16, 16);

    const outerHalo = new THREE.Mesh(outerHaloGeo, mats.liquidChromeMat);
    seraphAerial.add(outerHalo);

    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const bead = new THREE.Mesh(eyeBeadGeo, mats.ocularBeadMat);
      bead.position.set(Math.cos(angle) * 3.25, Math.sin(angle) * 3.25, 0);
      bead.rotation.y = -Math.PI / 2;
      outerHalo.add(bead);
    }

    const innerHalo = new THREE.Mesh(innerHaloGeo, mats.cobaltSignMat);
    seraphAerial.add(innerHalo);

    const crimsonRing = new THREE.Mesh(crimsonRingGeo, mats.crimsonCoreMat);
    seraphAerial.add(crimsonRing);

    const coreStar = new THREE.Mesh(coreStarGeo, mats.crimsonCoreMat);
    seraphAerial.add(coreStar);

    // 6 Articulated Procedural Feather-Blade Wings
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(1.9, 1.0, 4.4, 0.54);
    wingShape.lineTo(3.55, -0.06);
    wingShape.lineTo(4.05, -0.4);
    wingShape.lineTo(2.75, -0.64);
    wingShape.quadraticCurveTo(1.25, -0.74, 0, -0.28);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.09,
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
          tierIdx === 1 ? mats.cobaltSignMat : mats.liquidChromeMat
        );
        mesh.castShadow = !isSoftwareGl;
        if (side === -1) mesh.scale.x = -1;
        mesh.position.x = side * 1.25;
        pivot.add(mesh);
        pivot.rotation.z = side * baseAngle;
        pivot.position.z = -0.2 * tierIdx;
        seraphAerial.add(pivot);
        wingPivots.push({ group: pivot, baseZ: side * baseAngle, side, tier: tierIdx });
      });
    });

    disposables.push(
      centerSealGeo,
      centerSealRingGeo,
      pulseRingGeo,
      pulseRingMat,
      outerHaloGeo,
      innerHaloGeo,
      crimsonRingGeo,
      coreStarGeo,
      eyeBeadGeo,
      wingGeo
    );

    // 13. InstancedMesh: 64 Suspended Chrome & Starlight Motes floating over the Intersection
    const moteCount = 64;
    const moteGeo = new THREE.OctahedronGeometry(0.1, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.58,
      roughness: 0.15,
      metalness: 0.85,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    for (let i = 0; i < moteCount; i++) {
      const angle = i * 2.39996;
      const radius = 4.5 + (i % 12) * 2.1;
      const mx = Math.cos(angle) * radius;
      const mz = Math.sin(angle) * radius;
      const my = 3.2 + ((i * 19) % 100) * 0.14;
      const sc = 0.72 + (i % 5) * 0.15;
      _dummyPos.set(mx, my, mz);
      _dummyEuler.set(i * 0.4, i * 0.7, 0);
      _dummyQuat.setFromEuler(_dummyEuler);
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

    // 14. InstancedMesh: Interactive 3D Signal Rain Streaks (220 streaks, toggleable)
    const rainCount = 220;
    const rainGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.35, 4);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
    rainMesh.frustumCulled = false;
    rainMesh.visible = rainEnabledRef.current;

    const rainDrops = Array.from({ length: rainCount }, (_, i) => ({
      x: (((i * 73) % 100) / 100 - 0.5) * 66,
      y: ((i * 29) % 34) + 1,
      z: (((i * 47) % 100) / 100 - 0.5) * 66,
      speed: 14 + (i % 7) * 2.2,
    }));
    scene.add(rainMesh);

    disposables.push(moteGeo, moteMat, rainGeo, rainMat);

    // Pulse animation state
    let pulseProgress = -1; // -1 = inactive, 0..1 = expanding across intersection
    pulseTriggerRef.current = () => {
      pulseProgress = 0;
    };

    // 15. Dedicated Layer-1 Raycasting for Entity Beacons (Throttled Hover + Click)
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

    // 16. 3-Mode Theme Switcher (Sky + Fog + Road + Sidewalk + Lighting; Black City stays pitch-black unlit!)
    const applySceneTheme = (mode: RealityTheme) => {
      const isNight = mode === 'midnight';
      const isRiso = mode === 'risograph';
      const skyHex = isNight ? 0x050919 : isRiso ? 0xf2ede0 : 0xddeafe;
      scene.background = new THREE.Color(skyHex);
      scene.fog = new THREE.FogExp2(skyHex, isNight ? 0.0115 : isRiso ? 0.0068 : 0.0066);

      outerTerrainMat.color.setHex(isNight ? 0x060b19 : isRiso ? 0xe7e1d3 : 0xdbe6f6);
      centerPlazaMat.map = isNight ? nightCenterTex : isRiso ? risoCenterTex : dayCenterTex;
      centerPlazaMat.needsUpdate = true;

      roadMat.map = isNight ? nightRoadTex : isRiso ? risoRoadTex : dayRoadTex;
      roadMat.needsUpdate = true;

      sidewalkMat.map = isNight ? nightSidewalkTex : isRiso ? risoSidewalkTex : daySidewalkTex;
      sidewalkMat.needsUpdate = true;

      keyLight.intensity = isNight ? 1.05 : isRiso ? 2.25 : 2.15;
      hemiLight.intensity = isNight ? 0.62 : 1.18;
      mats.crimsonCoreMat.emissiveIntensity = isNight ? 1.55 : 0.85;
      mats.streetLampGlowMat.emissiveIntensity = isNight ? 2.3 : 0.9;
      busStopLight.intensity = isNight ? 3.2 : 1.6;
      payphoneLight.intensity = isNight ? 3.0 : 1.4;
      rainMat.color.setHex(isNight ? 0x60a5fa : 0x1d4ed8);
    };
    themeUpdaterRef.current = applySceneTheme;
    applySceneTheme(sceneTheme);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 17. Keyboard Exploration (WASD / Arrow + Shift Sprint + H Dock + R Rain + Space Pulse)
    const heldKeys: Record<string, boolean> = {};

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        setRainEnabled((prev) => !prev);
      } else if (e.code === 'Space') {
        e.preventDefault();
        pulseProgress = 0;
      } else if (e.key === 'Escape') {
        onCloseRef.current();
      } else {
        heldKeys[e.code] = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      heldKeys[e.code] = false;
    };

    // 18. Software-WebGL Safe Render Loop (afterDraw on SwiftShader, rAF on GPU)
    const startTimeMs = performance.now();
    let lastFrameMs = startTimeMs;
    let frameId = 0;
    let unmounted = false;
    let lastHudSync = 0;
    let lastReportedSector = '';
    let lastReportedPhase = '';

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
      const nowMs = performance.now();
      const dt = Math.min(Math.max((nowMs - lastFrameMs) / 1000, 0.001), 0.1);
      lastFrameMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;
      const pulseBoost = pulseProgress >= 0 ? 1 + (1 - pulseProgress) * 1.9 : 1;
      const speed = wingSpeedRef.current * pulseBoost;

      // Seraphim Halo & Articulated 6-Wing Kinematics
      outerHalo.rotation.z = elapsed * 0.22 * speed;
      innerHalo.rotation.y = elapsed * 0.48 * speed;
      innerHalo.rotation.x = Math.sin(elapsed * 0.5) * 0.35;
      crimsonRing.rotation.x = -elapsed * 0.65 * speed;
      coreStar.rotation.y = elapsed * 0.9 * speed;
      coreStar.rotation.z = elapsed * 0.4 * speed;
      chromeRibbonsGroup.rotation.y = -elapsed * 0.18 * speed;
      seraphAerial.position.y = 11.4 + Math.sin(elapsed * 1.3) * 0.28;
      motes.position.y = Math.sin(elapsed * 0.75) * 0.22;

      for (let i = 0; i < wingPivots.length; i++) {
        const w = wingPivots[i];
        const wave = Math.sin(elapsed * 1.8 * speed - w.tier * 0.55) * 0.14;
        w.group.rotation.z = w.baseZ + w.side * wave;
        w.group.rotation.y = w.side * Math.cos(elapsed * 1.4 * speed + w.tier) * 0.1;
      }

      // Entity Beacons Hover & Pulse Glow
      for (let i = 0; i < beaconVisuals.length; i++) {
        const bv = beaconVisuals[i];
        bv.crystal.rotation.y = elapsed * 0.85 + i;
        bv.crystal.position.y = 1.32 + Math.sin(elapsed * 2.0 + i) * 0.09;
        bv.ring.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 1.1 + i) * 0.25;
        bv.ring.rotation.y = -elapsed * 0.65;
        bv.mat.emissiveIntensity = pulseProgress >= 0 ? 0.72 + (1 - pulseProgress) * 1.5 : 0.72;
      }

      // Expanding Frequency Pulse Shockwave across the 4-way intersection
      if (pulseProgress >= 0) {
        pulseProgress += dt * 0.68;
        if (pulseProgress >= 1) {
          pulseProgress = -1;
          pulseRingMat.opacity = 0;
          pulseRingMesh.scale.setScalar(1);
        } else {
          const radiusScale = 1 + pulseProgress * 32;
          pulseRingMesh.scale.setScalar(radiusScale);
          pulseRingMat.opacity = (1 - pulseProgress) * 0.85;
          pulseRingMat.color.setHex(pulseProgress < 0.45 ? 0xe11d48 : 0x38bdf8);
        }
      }

      // 4-Way Traffic Signal State Machine Update
      const signal = computeTrafficSignalState(elapsed, trafficModeRef.current);
      trafficLamps.nsRed.emissiveIntensity = signal.nsLight === 'red' ? 2.6 : 0.06;
      trafficLamps.nsYellow.emissiveIntensity = signal.nsLight === 'yellow' ? 2.6 : 0.06;
      trafficLamps.nsGreen.emissiveIntensity = signal.nsLight === 'green' ? 2.6 : 0.06;
      trafficLamps.ewRed.emissiveIntensity = signal.ewLight === 'red' ? 2.6 : 0.06;
      trafficLamps.ewYellow.emissiveIntensity = signal.ewLight === 'yellow' ? 2.6 : 0.06;
      trafficLamps.ewGreen.emissiveIntensity = signal.ewLight === 'green' ? 2.6 : 0.06;
      trafficLamps.pedNsGo.emissiveIntensity = signal.pedNsWalk ? 2.2 : 0.05;
      trafficLamps.pedNsStop.emissiveIntensity = signal.pedNsWalk ? 0.05 : 2.1;
      trafficLamps.pedEwGo.emissiveIntensity = signal.pedEwWalk ? 2.2 : 0.05;
      trafficLamps.pedEwStop.emissiveIntensity = signal.pedEwWalk ? 0.05 : 2.1;

      // Toggleable 3D Signal Rain Streaks (Zero GC)
      const showRain = rainEnabledRef.current;
      rainMesh.visible = showRain;
      if (showRain) {
        _dummyQuat.identity();
        _dummyScale.set(1, 1, 1);
        for (let i = 0; i < rainCount; i++) {
          const drop = rainDrops[i];
          drop.y -= drop.speed * dt;
          if (drop.y < 0.4) drop.y = 32;
          _dummyPos.set(drop.x, drop.y, drop.z);
          _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
          rainMesh.setMatrixAt(i, _dummyMat);
        }
        rainMesh.instanceMatrix.needsUpdate = true;
      }

      // WASD / Arrow Horizontal Exploration with Shift Sprint & Safe Map Clamping
      const moveForward =
        (heldKeys['KeyW'] || heldKeys['ArrowUp'] ? 1 : 0) -
        (heldKeys['KeyS'] || heldKeys['ArrowDown'] ? 1 : 0);
      const moveRight =
        (heldKeys['KeyD'] || heldKeys['ArrowRight'] ? 1 : 0) -
        (heldKeys['KeyA'] || heldKeys['ArrowLeft'] ? 1 : 0);

      if (moveForward !== 0 || moveRight !== 0) {
        cameraFlightRef.current.active = false;
        const sprint = heldKeys['ShiftLeft'] || heldKeys['ShiftRight'] ? 1.85 : 1.0;
        camera.getWorldDirection(_forwardVec);
        _forwardVec.y = 0;
        if (_forwardVec.lengthSq() > 0.0001) _forwardVec.normalize();
        _rightVec.crossVectors(_forwardVec, camera.up).normalize();

        _moveDelta
          .set(0, 0, 0)
          .addScaledVector(_forwardVec, moveForward)
          .addScaledVector(_rightVec, moveRight)
          .normalize()
          .multiplyScalar(11.5 * sprint * dt);

        const nextTarget = clampExplorePosition(
          controls.target.x + _moveDelta.x,
          controls.target.z + _moveDelta.z
        );
        const appliedDx = nextTarget.x - controls.target.x;
        const appliedDz = nextTarget.z - controls.target.z;
        camera.position.x += appliedDx;
        camera.position.z += appliedDz;
        controls.target.x = nextTarget.x;
        controls.target.z = nextTarget.z;
      } else if (cameraFlightRef.current.active) {
        _targetPos.set(...cameraFlightRef.current.pos);
        _targetLook.set(...cameraFlightRef.current.target);
        const alpha = 1 - Math.exp(-4.5 * dt);
        camera.position.lerp(_targetPos, alpha);
        controls.target.lerp(_targetLook, alpha);
        if (
          camera.position.distanceTo(_targetPos) < 0.08 &&
          controls.target.distanceTo(_targetLook) < 0.08
        ) {
          cameraFlightRef.current.active = false;
        }
      }

      // Throttled HUD Sector & Traffic Phase Sync (~3Hz, only triggers React state on change)
      if (elapsed - lastHudSync > 0.35) {
        lastHudSync = elapsed;
        const nextSector = describeIntersectionSector(controls.target.x, controls.target.z);
        if (nextSector !== lastReportedSector) {
          lastReportedSector = nextSector;
          setCurrentSector(nextSector);
        }
        if (signal.phaseLabel !== lastReportedPhase) {
          lastReportedPhase = signal.phaseLabel;
          setTrafficPhaseLabel(signal.phaseLabel);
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
      pulseTriggerRef.current = null;
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const cycleSceneTheme = () => {
    const idx = NEXT_THEME_ORDER.indexOf(sceneTheme);
    setSceneTheme(NEXT_THEME_ORDER[(idx + 1) % NEXT_THEME_ORDER.length]);
  };

  const beaconEntities = entities.slice(0, beaconPlacements.length);
  const safeSelectedIdx =
    selectedBeaconIndex < beaconEntities.length ? selectedBeaconIndex : 0;
  const activeInspectEntity =
    (hoveredBeaconIndex !== null ? beaconEntities[hoveredBeaconIndex] : null) ||
    beaconEntities[safeSelectedIdx] ||
    entities[0];
  const hoveredPlacement =
    hoveredBeaconIndex !== null ? beaconPlacements[hoveredBeaconIndex] : null;

  return (
    <div
      className="fixed inset-0 z-50 w-screen h-screen overflow-hidden bg-[#050919]"
      role="dialog"
      aria-modal="true"
      aria-label="Ngã Tư Điện Trụ 3D và Thành Phố Nền Đen"
      data-state="dreamscape-3d-active"
    >
      <div
        ref={canvasMountRef}
        data-testid="dreamscape-webgl-canvas"
        className="w-full h-full"
      />

      {/* Minimal Top Bar Spec Badge & Exit Button (Solid Surfaces, Zero Center Occlusion) */}
      <div className="pointer-events-none fixed top-4 left-4 right-4 z-10 flex items-start justify-between gap-4">
        <div
          data-testid="dreamscape-sector-badge"
          className="pointer-events-auto px-3.5 py-2 bg-white dark:bg-[#070B19] border-2 border-[#070B19] dark:border-[#60A5FA] shadow-[4px_4px_0px_#0022FF] max-w-[660px]"
        >
          <div className="font-pixel text-sm sm:text-base font-bold text-[#070B19] dark:text-white flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>NGÃ TƯ ĐIỆN TRỤ 3D · 04:44</span>
            <span className="font-tech text-[11px] font-normal text-[#0022FF] dark:text-[#60A5FA]">
              {currentSector}
            </span>
          </div>
          <div className="font-tech text-[11px] text-slate-600 dark:text-slate-400">
            {trafficPhaseLabel} · WASD + Shift dạo phố · Space phát sóng · [H] ẩn bảng
          </div>
          {hoveredBeaconIndex !== null && beaconEntities[hoveredBeaconIndex] && (
            <div className="mt-1 font-tech text-[11px] font-bold text-[#E11D48] dark:text-[#FB7185]">
              Tín hiệu: {beaconEntities[hoveredBeaconIndex].id} ·{' '}
              {beaconEntities[hoveredBeaconIndex].name}
              {hoveredPlacement ? ` (${hoveredPlacement.quadrantLabel})` : ''} — Nhấp mở hồ sơ
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          data-testid="dreamscape-exit-btn"
          className="pointer-events-auto px-3.5 py-2 bg-[#E11D48] text-white font-sans text-xs font-bold border-2 border-[#070B19] dark:border-white shadow-[4px_4px_0px_#070B19] hover:opacity-95 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <span>Rời Cõi 3D</span>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Solid Surface, Zero backdrop-filter over WebGL) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3.5 z-10 flex justify-center px-3">
        <div
          className="pointer-events-auto w-full max-w-[1160px] transition-transform duration-200"
          style={{
            transform: dockCollapsed ? 'translateY(calc(100% - 34px))' : 'translateY(0)',
          }}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((prev) => !prev)}
              data-testid="dreamscape-dock-toggle"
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

          <div className="p-2.5 bg-white dark:bg-[#080E22] border-2 border-[#070B19] dark:border-[#60A5FA] shadow-[6px_6px_0px_#0022FF] space-y-2">
            {/* Row 1: 5 Camera Presets + Wing Speed Slider */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Compass className="w-4 h-4 text-[#0022FF] dark:text-[#60A5FA] shrink-0" />
                {CAMERA_PRESET_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectPreset(key)}
                    data-testid={`dreamscape-preset-${key}`}
                    className={`px-2.5 py-1 font-sans text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                      preset === key
                        ? 'bg-[#0022FF] text-white border-[#070B19]'
                        : 'bg-[#F8FAFC] dark:bg-[#0D1633] text-[#070B19] dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-[#0022FF]'
                    }`}
                  >
                    {CAMERA_PRESETS[key].label}
                  </button>
                ))}
              </div>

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
            </div>

            {/* Row 2: Interactive Intersection Controls + Entity Beacon Quick-Fly */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCycleTrafficMode}
                  data-testid="dreamscape-traffic-btn"
                  className={`px-2.5 py-1 font-sans text-xs font-bold border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    trafficMode === 'lockdown'
                      ? 'bg-[#E11D48] text-white border-[#070B19]'
                      : trafficMode === 'liminal0444'
                        ? 'bg-[#D97706] text-white border-[#070B19]'
                        : 'bg-[#F8FAFC] dark:bg-[#0D1633] text-[#070B19] dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:border-[#0022FF]'
                  }`}
                >
                  <TrafficCone className="w-3.5 h-3.5" />
                  <span>{TRAFFIC_MODE_LABELS[trafficMode]}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRainEnabled((prev) => !prev)}
                  data-testid="dreamscape-rain-btn"
                  aria-pressed={rainEnabled}
                  className={`px-2.5 py-1 font-sans text-xs font-bold border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    rainEnabled
                      ? 'bg-[#0284C7] text-white border-[#070B19]'
                      : 'bg-[#F8FAFC] dark:bg-[#0D1633] text-[#070B19] dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:border-[#0022FF]'
                  }`}
                >
                  <CloudRain className="w-3.5 h-3.5" />
                  <span>{rainEnabled ? 'Mưa: Bật' : 'Mưa: Tắt'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleEmitPulse}
                  data-testid="dreamscape-pulse-btn"
                  className="px-2.5 py-1 bg-[#070B19] dark:bg-[#1E293B] text-white font-sans text-xs font-bold border border-[#E11D48] hover:bg-[#E11D48] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Radio className="w-3.5 h-3.5 text-[#FB7185]" />
                  <span>Sóng 04:44</span>
                </button>

                <button
                  type="button"
                  onClick={cycleSceneTheme}
                  data-testid="dreamscape-theme-btn"
                  className="px-2.5 py-1 bg-[#070B19] dark:bg-[#1E3A8A] text-white font-sans text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Palette className="w-3.5 h-3.5 text-[#60A5FA]" />
                  <span>{THEME_DISPLAY_LABEL[sceneTheme]}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {beaconEntities.length > 0 && (
                  <>
                    <select
                      aria-label="Chọn tín hiệu thực thể trong ngã tư 3D"
                      value={safeSelectedIdx}
                      onChange={(e) => handleFlyToBeacon(Number(e.target.value))}
                      className="px-2 py-1 bg-[#F8FAFC] dark:bg-[#0D1633] text-[#070B19] dark:text-slate-100 border border-slate-300 dark:border-slate-700 font-tech text-xs max-w-[190px] truncate"
                    >
                      {beaconEntities.map((ent, idx) => (
                        <option key={ent.id} value={idx}>
                          {ent.id} · {ent.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleFlyToBeacon(safeSelectedIdx)}
                      data-testid="dreamscape-fly-beacon-btn"
                      className="px-2.5 py-1 bg-[#F8FAFC] dark:bg-[#0D1633] text-[#070B19] dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:border-[#0022FF] font-sans text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <Navigation className="w-3.5 h-3.5 text-[#0022FF] dark:text-[#60A5FA]" />
                      <span>Bay Tới</span>
                    </button>
                  </>
                )}

                {activeInspectEntity && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectEntity(activeInspectEntity);
                    }}
                    className="px-2.5 py-1 bg-[#0022FF] text-white font-sans text-xs font-bold hover:bg-[#0047AB] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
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
    </div>
  );
};
