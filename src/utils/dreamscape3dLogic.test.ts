import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  ROAD_CORRIDOR_CLEARANCE,
  clampExplorePosition,
  computeBeaconFlyToTarget,
  computeBeaconPlacements,
  computeTrafficSignalState,
  describeIntersectionSector,
  generateBlackCitySkyline,
} from './dreamscape3dLogic.ts';

test('generateBlackCitySkyline creates deterministic dark background buildings clear of all 4 avenues', () => {
  const skylineA = generateBlackCitySkyline(44407);
  const skylineB = generateBlackCitySkyline(44407);

  assert.ok(skylineA.length >= 60, `Expected dense city skyline (>=60 buildings), got ${skylineA.length}`);
  assert.deepEqual(skylineA, skylineB, 'Skyline generation must be deterministic');

  // Verify all 4 quadrants have buildings
  const hasNW = skylineA.some((b) => b.x < -20 && b.z < -20);
  const hasNE = skylineA.some((b) => b.x > 20 && b.z < -20);
  const hasSW = skylineA.some((b) => b.x < -20 && b.z > 20);
  const hasSE = skylineA.some((b) => b.x > 20 && b.z > 20);
  assert.ok(hasNW && hasNE && hasSW && hasSE, 'All 4 urban quadrants must have dark background towers');

  // Ensure near/midground blocks never collide with the central 4-way road + sidewalk corridors
  for (const b of skylineA) {
    const dist = Math.hypot(b.x, b.z);
    if (dist < 88) {
      const clearX = Math.abs(b.x) - b.width / 2 >= ROAD_CORRIDOR_CLEARANCE;
      const clearZ = Math.abs(b.z) - b.depth / 2 >= ROAD_CORRIDOR_CLEARANCE;
      assert.ok(
        clearX && clearZ,
        `Midground building #${b.id} at (${b.x}, ${b.z}) overlaps road corridor`
      );
    }
    assert.ok(b.height >= 14, 'Buildings should have meaningful vertical silhouette');
  }
});

test('computeTrafficSignalState handles auto cycle, liminal 04:44 blink, and red lockdown', () => {
  const nsGreen = computeTrafficSignalState(2.0, 'auto');
  assert.equal(nsGreen.nsLight, 'green');
  assert.equal(nsGreen.ewLight, 'red');
  assert.equal(nsGreen.pedNsWalk, true);
  assert.equal(nsGreen.pedEwWalk, false);

  const ewGreen = computeTrafficSignalState(10.0, 'auto');
  assert.equal(ewGreen.nsLight, 'red');
  assert.equal(ewGreen.ewLight, 'green');
  assert.equal(ewGreen.pedEwWalk, true);

  const allRed = computeTrafficSignalState(8.0, 'auto');
  assert.equal(allRed.nsLight, 'red');
  assert.equal(allRed.ewLight, 'red');

  const lockdown = computeTrafficSignalState(3.0, 'lockdown');
  assert.equal(lockdown.nsLight, 'red');
  assert.equal(lockdown.ewLight, 'red');

  const blinkOn = computeTrafficSignalState(0.1, 'liminal0444');
  const blinkOff = computeTrafficSignalState(0.5, 'liminal0444');
  assert.equal(blinkOn.nsLight, 'yellow');
  assert.equal(blinkOff.nsLight, 'off');
});

test('computeBeaconPlacements and fly-to camera targets cover wide intersection quadrants', () => {
  const placements = computeBeaconPlacements(8);
  assert.equal(placements.length, 8);

  const fly = computeBeaconFlyToTarget(placements[0]);
  assert.equal(fly.target[0], placements[0].x);
  assert.equal(fly.target[2], placements[0].z);
  assert.ok(fly.pos[1] > 2, 'Fly-to camera should remain at comfortable eye level');

  assert.ok(CAMERA_PRESETS.intersection.pos[1] > 8);
  assert.ok(CAMERA_PRESETS.aerial.pos[1] > 30);
});

test('clampExplorePosition and describeIntersectionSector report accurate wide-map coordinates', () => {
  const clamped = clampExplorePosition(120, -90, 56);
  assert.deepEqual(clamped, { x: 56, z: -56 });

  assert.match(describeIntersectionSector(0, 0), /Tâm Ngã Tư/);
  assert.match(describeIntersectionSector(0, -30), /Bắc/);
  assert.match(describeIntersectionSector(30, 0), /Đông/);
  assert.match(describeIntersectionSector(-20, -20), /Tây-Bắc/);
});
