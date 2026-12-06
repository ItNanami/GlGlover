export type CameraPresetKey =
  | 'intersection'
  | 'street'
  | 'busstop'
  | 'payphone'
  | 'aerial';

export type TrafficSignalMode = 'auto' | 'liminal0444' | 'lockdown';

export type SignalLampColor = 'green' | 'yellow' | 'red' | 'off';

export interface CameraPresetConfig {
  pos: [number, number, number];
  target: [number, number, number];
  label: string;
}

export interface BlackCityBuildingSpec {
  id: number;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  shade: number; // Dark charcoal/obsidian tint multiplier (0.75..1.15)
  hasSetback: boolean;
  setbackWidth: number;
  setbackDepth: number;
  setbackHeight: number;
  roofFeature: 'none' | 'penthouse' | 'spire' | 'tank';
  rotationY: number;
}

export interface BeaconPlacement {
  index: number;
  x: number;
  z: number;
  quadrantLabel: string;
  accentHex: number;
}

export interface TrafficSignalSnapshot {
  nsLight: SignalLampColor;
  ewLight: SignalLampColor;
  pedNsWalk: boolean;
  pedEwWalk: boolean;
  phaseLabel: string;
}

export const INTERSECTION_HALF_SIZE = 10.5;
export const AVENUE_HALF_WIDTH = 7.0;
export const SIDEWALK_WIDTH = 3.4;
export const ROAD_CORRIDOR_CLEARANCE = 14.5;
export const EXPLORE_MAX_RADIUS = 56;

export const CAMERA_PRESETS: Record<CameraPresetKey, CameraPresetConfig> = {
  intersection: {
    pos: [22.5, 11.2, 24.5],
    target: [0, 5.4, 0],
    label: 'Ngã Tư Toàn Cảnh',
  },
  street: {
    pos: [6.8, 2.15, 14.6],
    target: [-1.8, 6.2, -5.5],
    label: 'Góc Phố 04:44',
  },
  busstop: {
    pos: [-4.5, 2.55, -7.8],
    target: [-12.6, 1.85, -13.2],
    label: 'Đình Lưu Số 0',
  },
  payphone: {
    pos: [6.4, 2.5, -6.4],
    target: [13.2, 1.9, -12.6],
    label: 'Trạm Điện Thoại',
  },
  aerial: {
    pos: [0.5, 42.0, 34.0],
    target: [0, 2.0, 0],
    label: 'Góc Nhìn Toàn Khu',
  },
};

export const TRAFFIC_MODE_ORDER: TrafficSignalMode[] = [
  'auto',
  'liminal0444',
  'lockdown',
];

export const TRAFFIC_MODE_LABELS: Record<TrafficSignalMode, string> = {
  auto: 'Đèn: Tự Động',
  liminal0444: 'Đèn: Chớp 04:44',
  lockdown: 'Đèn: Phong Tỏa',
};

/** Deterministic PRNG (Mulberry32) so the surrounding black skyline is stable and testable. */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates deterministic unlit dark city buildings surrounding all 4 quadrants of the
 * wide 4-way intersection plus distant avenue backdrop monoliths, strictly keeping the
 * 4 road corridors and sidewalks clear.
 */
export function generateBlackCitySkyline(seed = 44407): BlackCityBuildingSpec[] {
  const rand = createSeededRandom(seed);
  const buildings: BlackCityBuildingSpec[] = [];
  let idCounter = 0;

  const pushBuilding = (
    x: number,
    z: number,
    width: number,
    depth: number,
    height: number,
    allowRotation = false
  ) => {
    const hasSetback = height > 22 && rand() > 0.35;
    const setbackScale = 0.56 + rand() * 0.22;
    const roofRoll = rand();
    const roofFeature: BlackCityBuildingSpec['roofFeature'] =
      roofRoll < 0.28
        ? 'penthouse'
        : roofRoll < 0.52
          ? 'spire'
          : roofRoll < 0.72
            ? 'tank'
            : 'none';

    buildings.push({
      id: idCounter++,
      x,
      z,
      width,
      depth,
      height,
      shade: 0.78 + rand() * 0.34,
      hasSetback,
      setbackWidth: width * setbackScale,
      setbackDepth: depth * setbackScale,
      setbackHeight: 4 + rand() * Math.min(14, height * 0.35),
      roofFeature,
      rotationY: allowRotation ? (Math.floor(rand() * 4) * Math.PI) / 2 : 0,
    });
  };

  // 1. Midground Urban Blocks across all 4 quadrants (outside sidewalk/road clearance)
  const quadrantSigns: Array<[number, number]> = [
    [-1, -1], // NW
    [1, -1],  // NE
    [-1, 1],  // SW
    [1, 1],   // SE
  ];

  // Grid slots per quadrant: x and z offsets from center
  const slotOffsets = [22, 34, 48, 64, 82];

  for (const [sx, sz] of quadrantSigns) {
    for (let ix = 0; ix < slotOffsets.length; ix++) {
      for (let iz = 0; iz < slotOffsets.length; iz++) {
        // Leave inner corner plaza breathing room for our hero street landmarks
        if (ix === 0 && iz === 0) continue;
        // Thin out the very farthest diagonal corners for organic skyline rhythm
        if (ix === slotOffsets.length - 1 && iz === slotOffsets.length - 1 && rand() > 0.45) {
          continue;
        }
        // Create occasional narrow alleyways between dark mid-rise buildings
        if (ix >= 2 && iz >= 2 && rand() < 0.16) continue;

        const baseX = sx * slotOffsets[ix];
        const baseZ = sz * slotOffsets[iz];
        const jitterX = (rand() - 0.5) * 3.2;
        const jitterZ = (rand() - 0.5) * 3.2;
        const x = baseX + jitterX;
        const z = baseZ + jitterZ;

        const dist = Math.hypot(x, z);
        const width = 7.2 + rand() * 5.8;
        const depth = 7.2 + rand() * 5.8;

        // Guarantee building footprint NEVER encroaches on road + sidewalk corridor
        const minEdgeX = Math.abs(x) - width / 2;
        const minEdgeZ = Math.abs(z) - depth / 2;
        if (minEdgeX < ROAD_CORRIDOR_CLEARANCE || minEdgeZ < ROAD_CORRIDOR_CLEARANCE) {
          continue;
        }

        // Taller monoliths further back, medium dark commercial blocks near avenues
        const heightBase = 14 + (dist / 95) * 36;
        const height = Math.round((heightBase + rand() * 24) * 10) / 10;

        pushBuilding(x, z, width, depth, height, true);
      }
    }
  }

  // 2. Distant Skyline Backdrop Megastructures framing the far ends of all 4 avenues
  const farMonolithRing = 20;
  for (let i = 0; i < farMonolithRing; i++) {
    const angle = (i / farMonolithRing) * Math.PI * 2 + 0.14;
    const radius = 98 + (i % 3) * 11 + rand() * 6;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const width = 13 + rand() * 11;
    const depth = 13 + rand() * 11;
    const height = 44 + rand() * 44;
    pushBuilding(x, z, width, depth, height, false);
  }

  return buildings;
}

/** Places up to 8 interactive entity beacons around the 4 corners & 4 avenue approaches. */
export function computeBeaconPlacements(maxCount = 8): BeaconPlacement[] {
  const templates: Array<Omit<BeaconPlacement, 'index'>> = [
    { x: -11.8, z: -11.2, quadrantLabel: 'Góc Tây-Bắc · Đình Lưu', accentHex: 0x0022ff },
    { x: 11.8, z: -11.2, quadrantLabel: 'Góc Đông-Bắc · Trạm Điện Thoại', accentHex: 0xe11d48 },
    { x: -11.8, z: 11.2, quadrantLabel: 'Góc Tây-Nam · Biển Báo', accentHex: 0x0022ff },
    { x: 11.8, z: 11.2, quadrantLabel: 'Góc Đông-Nam · Ngã Tư', accentHex: 0xe11d48 },
    { x: -8.6, z: -26.5, quadrantLabel: 'Đại Lộ Bắc · Cột Trụ 01', accentHex: 0x38bdf8 },
    { x: 8.6, z: 26.5, quadrantLabel: 'Đại Lộ Nam · Cột Trụ 02', accentHex: 0xe11d48 },
    { x: 26.5, z: -8.6, quadrantLabel: 'Đại Lộ Đông · Cột Trụ 03', accentHex: 0x0022ff },
    { x: -26.5, z: 8.6, quadrantLabel: 'Đại Lộ Tây · Cột Trụ 04', accentHex: 0x38bdf8 },
  ];

  const clamped = Math.max(0, Math.min(maxCount, templates.length));
  return templates.slice(0, clamped).map((tpl, idx) => ({
    index: idx,
    ...tpl,
  }));
}

/** Computes a smooth camera fly-to target looking at a specific entity beacon. */
export function computeBeaconFlyToTarget(
  beacon: BeaconPlacement
): { pos: [number, number, number]; target: [number, number, number] } {
  const dist = Math.hypot(beacon.x, beacon.z) || 1;
  // Pull camera slightly toward the intersection center so the building backdrop frames the beacon
  const towardCenterX = -beacon.x / dist;
  const towardCenterZ = -beacon.z / dist;
  return {
    pos: [
      beacon.x + towardCenterX * 5.8 + (beacon.z >= 0 ? 1.8 : -1.8),
      2.85,
      beacon.z + towardCenterZ * 5.8 + (beacon.x >= 0 ? -1.8 : 1.8),
    ],
    target: [beacon.x, 1.55, beacon.z],
  };
}

/** Deterministic 4-way traffic signal controller for real-time intersection animation. */
export function computeTrafficSignalState(
  elapsedSeconds: number,
  mode: TrafficSignalMode
): TrafficSignalSnapshot {
  if (mode === 'lockdown') {
    return {
      nsLight: 'red',
      ewLight: 'red',
      pedNsWalk: false,
      pedEwWalk: false,
      phaseLabel: 'PHONG TỎA ĐỎ · CẤM SANG ĐƯỜNG',
    };
  }

  if (mode === 'liminal0444') {
    const blinkOn = Math.floor(elapsedSeconds * 2.2) % 2 === 0;
    return {
      nsLight: blinkOn ? 'yellow' : 'off',
      ewLight: blinkOn ? 'red' : 'off',
      pedNsWalk: blinkOn,
      pedEwWalk: false,
      phaseLabel: 'TẦN SỐ 04:44 · CHỚP CẢNH BÁO',
    };
  }

  // 16-second automatic 4-way cycle:
  // 0..6: NS Green, EW Red
  // 6..7.5: NS Yellow, EW Red
  // 7.5..8.5: All Red clearance
  // 8.5..14.5: NS Red, EW Green
  // 14.5..16: NS Red, EW Yellow
  const t = ((elapsedSeconds % 16) + 16) % 16;
  if (t < 6) {
    return {
      nsLight: 'green',
      ewLight: 'red',
      pedNsWalk: true,
      pedEwWalk: false,
      phaseLabel: 'TRỤC BẮC-NAM THÔNG · ĐÔNG-TÂY DỪNG',
    };
  }
  if (t < 7.5) {
    return {
      nsLight: 'yellow',
      ewLight: 'red',
      pedNsWalk: false,
      pedEwWalk: false,
      phaseLabel: 'CHUYỂN PHA TRỤC BẮC-NAM',
    };
  }
  if (t < 8.5) {
    return {
      nsLight: 'red',
      ewLight: 'red',
      pedNsWalk: false,
      pedEwWalk: false,
      phaseLabel: 'GIÃN CÁCH NGÃ TƯ',
    };
  }
  if (t < 14.5) {
    return {
      nsLight: 'red',
      ewLight: 'green',
      pedNsWalk: false,
      pedEwWalk: true,
      phaseLabel: 'TRỤC ĐÔNG-TÂY THÔNG · BẮC-NAM DỪNG',
    };
  }
  return {
    nsLight: 'red',
    ewLight: 'yellow',
    pedNsWalk: false,
    pedEwWalk: false,
    phaseLabel: 'CHUYỂN PHA TRỤC ĐÔNG-TÂY',
  };
}

/** Clamps free WASD exploration inside the wide intersection map perimeter. */
export function clampExplorePosition(
  x: number,
  z: number,
  maxRadius = EXPLORE_MAX_RADIUS
): { x: number; z: number } {
  const clampedX = Math.max(-maxRadius, Math.min(maxRadius, x));
  const clampedZ = Math.max(-maxRadius, Math.min(maxRadius, z));
  return { x: clampedX, z: clampedZ };
}

/** Human-readable Vietnamese sector label based on current camera/player XZ coordinates. */
export function describeIntersectionSector(x: number, z: number): string {
  if (Math.abs(x) <= INTERSECTION_HALF_SIZE && Math.abs(z) <= INTERSECTION_HALF_SIZE) {
    return 'Tâm Ngã Tư · Vạch Chéo 04:44';
  }
  if (Math.abs(x) <= AVENUE_HALF_WIDTH + SIDEWALK_WIDTH) {
    return z < 0 ? 'Đại Lộ Điện Trụ Bắc' : 'Đại Lộ Điện Trụ Nam';
  }
  if (Math.abs(z) <= AVENUE_HALF_WIDTH + SIDEWALK_WIDTH) {
    return x > 0 ? 'Đại Lộ Điện Trụ Đông' : 'Đại Lộ Điện Trụ Tây';
  }
  if (x < 0 && z < 0) return 'Khu Tây-Bắc · Đình Lưu Số 0';
  if (x > 0 && z < 0) return 'Khu Đông-Bắc · Trạm Điện Thoại';
  if (x < 0 && z > 0) return 'Khu Tây-Nam · Hành Lang Biển Báo';
  return 'Khu Đông-Nam · Đài Quan Sát';
}
