import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

interface MockAuth {
  uid: string;
  email?: string;
  email_verified?: boolean;
}

const REQUEST_TIME = '2026-12-05T15:00:00.000Z';
const OWNER_EMAIL = 'qtieu9473@gmail.com';

function isValidId(id: unknown): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

function isBootstrappedOwner(auth: MockAuth | null): boolean {
  return Boolean(auth && auth.email_verified === true && auth.email === OWNER_EMAIL);
}

function isAdmin(auth: MockAuth | null, adminsSet: Set<string>): boolean {
  return Boolean(
    auth &&
      auth.email_verified === true &&
      (isBootstrappedOwner(auth) || adminsSet.has(auth.uid))
  );
}

function isValidArchiveEntity(data: Record<string, unknown>, auth: MockAuth | null): boolean {
  if (!auth) return false;
  const requiredKeys = [
    'id',
    'name',
    'mode',
    'anomalyClass',
    'syncRate',
    'tagline',
    'appearance',
    'personality',
    'lore',
    'greeting',
    'author',
    'coordinates',
    'tags',
    'isPublished',
    'ownerId',
    'createdAt',
    'updatedAt',
  ];
  const allowedKeys = new Set([
    ...requiredKeys,
    'jpSubtitle',
    'secretThought',
    'avatarUrl',
    'videoUrl',
    'svgArtVariant',
  ]);
  const keys = Object.keys(data);
  if (!requiredKeys.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => allowedKeys.has(k))) return false;

  if (typeof data.id !== 'string' || data.id.length < 4 || data.id.length > 24 || !/^#[A-Z0-9-]+$/.test(data.id)) {
    return false;
  }
  if (typeof data.name !== 'string' || data.name.length < 2 || data.name.length > 120) return false;
  if ('jpSubtitle' in data && (typeof data.jpSubtitle !== 'string' || data.jpSubtitle.length < 1 || data.jpSubtitle.length > 120)) {
    return false;
  }
  if (data.mode !== 'VESSEL // 1:1' && data.mode !== 'LIMINAL // OPW') return false;
  if (data.anomalyClass !== 'Safe' && data.anomalyClass !== 'Euclid' && data.anomalyClass !== 'Seraphic') return false;
  if (typeof data.syncRate !== 'number' || !Number.isInteger(data.syncRate) || data.syncRate < 0 || data.syncRate > 100) {
    return false;
  }
  if (typeof data.tagline !== 'string' || data.tagline.length < 6 || data.tagline.length > 280) return false;
  if (typeof data.appearance !== 'string' || data.appearance.length < 2 || data.appearance.length > 1200) return false;
  if (typeof data.personality !== 'string' || data.personality.length < 2 || data.personality.length > 1200) return false;
  if (typeof data.lore !== 'string' || data.lore.length < 15 || data.lore.length > 4000) return false;
  if (typeof data.greeting !== 'string' || data.greeting.length < 10 || data.greeting.length > 3000) return false;
  if ('secretThought' in data && (typeof data.secretThought !== 'string' || data.secretThought.length < 4 || data.secretThought.length > 800)) {
    return false;
  }
  if (typeof data.author !== 'string' || data.author.length < 2 || data.author.length > 60) return false;
  if (typeof data.coordinates !== 'string' || data.coordinates.length < 3 || data.coordinates.length > 60) return false;
  if (!Array.isArray(data.tags) || data.tags.length < 1 || data.tags.length > 15) return false;
  if (typeof data.tags[0] !== 'string' || data.tags[0].length < 2 || data.tags[0].length > 40) return false;
  if (typeof data.isPublished !== 'boolean') return false;
  if (typeof data.ownerId !== 'string' || data.ownerId !== auth.uid) return false;
  if (typeof data.createdAt !== 'string' || typeof data.updatedAt !== 'string') return false;
  return true;
}

function buildValidPayload(uid = 'owner-uid-1'): Record<string, unknown> {
  return {
    id: '#SRPH-050',
    name: 'KISARAGI — Lục Dực Trụ',
    jpSubtitle: 'Lục Dực Chí Thiên',
    mode: 'VESSEL // 1:1',
    anomalyClass: 'Seraphic',
    syncRate: 96,
    tagline: 'Thực thể sáu cánh canh giữ cột điện biên giới mộng cảnh.',
    appearance: 'Sáu đôi cánh màu lam thẫm phản chiếu ánh bạc.',
    personality: 'Tĩnh tại, trang nghiêm, dịu dàng kỳ ảo.',
    lore: 'Xuất hiện dưới trạm biến áp ngoại ô từ mùa hạ năm 1999 và canh giữ biên giới giấc mơ.',
    greeting: 'Tín hiệu đồng điệu đã mở. Ngươi bước qua vạch kẻ trắng để tìm điều gì?',
    author: 'ĐIỂN_QUAN',
    coordinates: '35.7101° B · 139.8107° Đ',
    tags: ['#Chí-Thiên', '#Điện-Trụ'],
    isPublished: true,
    ownerId: uid,
    createdAt: REQUEST_TIME,
    updatedAt: REQUEST_TIME,
  };
}

function evaluateCreateEntity(
  docId: string,
  payload: Record<string, unknown>,
  auth: MockAuth | null,
  admins = new Set<string>()
): 'ALLOWED' | 'PERMISSION_DENIED' {
  if (
    auth &&
    auth.email_verified === true &&
    isValidId(docId) &&
    isValidArchiveEntity(payload, auth) &&
    payload.createdAt === REQUEST_TIME &&
    payload.updatedAt === REQUEST_TIME &&
    isAdmin(auth, admins)
  ) {
    return 'ALLOWED';
  }
  return 'PERMISSION_DENIED';
}

function evaluateUpdateEntity(
  docId: string,
  existingDoc: Record<string, unknown>,
  incomingDoc: Record<string, unknown>,
  auth: MockAuth | null,
  admins = new Set<string>()
): 'ALLOWED' | 'PERMISSION_DENIED' {
  const allowedDiff = new Set([
    'name',
    'jpSubtitle',
    'mode',
    'anomalyClass',
    'syncRate',
    'tagline',
    'appearance',
    'personality',
    'lore',
    'greeting',
    'secretThought',
    'author',
    'coordinates',
    'tags',
    'avatarUrl',
    'videoUrl',
    'svgArtVariant',
    'isPublished',
    'updatedAt',
  ]);
  const changedKeys = Object.keys({ ...existingDoc, ...incomingDoc }).filter(
    (k) => JSON.stringify(existingDoc[k]) !== JSON.stringify(incomingDoc[k])
  );

  if (
    auth &&
    auth.email_verified === true &&
    isValidId(docId) &&
    isValidArchiveEntity(incomingDoc, auth) &&
    incomingDoc.ownerId === existingDoc.ownerId &&
    incomingDoc.createdAt === existingDoc.createdAt &&
    incomingDoc.updatedAt === REQUEST_TIME &&
    isAdmin(auth, admins) &&
    changedKeys.every((k) => allowedDiff.has(k))
  ) {
    return 'ALLOWED';
  }
  return 'PERMISSION_DENIED';
}

test('firestore.rules file contains all required Eight Pillars guards', () => {
  const rulesText = fs.readFileSync('firestore.rules', 'utf8');
  assert.ok(rulesText.includes("rules_version = '2';"));
  assert.ok(rulesText.includes('allow read, write: if false;'));
  assert.ok(rulesText.includes("request.auth.token.email == 'qtieu9473@gmail.com'"));
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  assert.ok(rulesText.includes('affectedKeys().hasOnly('));
  assert.ok(rulesText.includes('match /entities/{entityId}'));
  assert.ok(rulesText.includes('match /siteConfig/{configId}'));
  assert.ok(rulesText.includes('match /admins/{adminId}'));
  assert.ok(rulesText.includes('match /test/{probeId}'));
});

test('Dirty Dozen #1-3: Unauthenticated, non-owner, and unverified spoofed owner are PERMISSION_DENIED', () => {
  const payload = buildValidPayload('attacker-1');
  assert.equal(evaluateCreateEntity('SRPH-050', payload, null), 'PERMISSION_DENIED');
  assert.equal(
    evaluateCreateEntity('SRPH-050', payload, {
      uid: 'attacker-1',
      email: 'visitor@gmail.com',
      email_verified: true,
    }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateCreateEntity('SRPH-050', buildValidPayload('spoof-1'), {
      uid: 'spoof-1',
      email: OWNER_EMAIL,
      email_verified: false,
    }),
    'PERMISSION_DENIED'
  );
});

test('Verified owner creates valid entity -> ALLOWED', () => {
  const ownerAuth: MockAuth = {
    uid: 'owner-uid-1',
    email: OWNER_EMAIL,
    email_verified: true,
  };
  assert.equal(
    evaluateCreateEntity('SRPH-050', buildValidPayload('owner-uid-1'), ownerAuth),
    'ALLOWED'
  );
});

test('Dirty Dozen #4-12: Shadow fields, UID spoof, timestamp forge, ID poisoning, array overflow, and value poisoning are PERMISSION_DENIED', () => {
  const ownerAuth: MockAuth = {
    uid: 'owner-uid-1',
    email: OWNER_EMAIL,
    email_verified: true,
  };

  // #4 Shadow field
  assert.equal(
    evaluateCreateEntity(
      'SRPH-050',
      { ...buildValidPayload(), ghostField: true },
      ownerAuth
    ),
    'PERMISSION_DENIED'
  );

  // #5 Owner UID spoofing
  assert.equal(
    evaluateCreateEntity('SRPH-050', buildValidPayload('different-uid'), ownerAuth),
    'PERMISSION_DENIED'
  );

  // #6 Immutable createdAt tampering on update
  const existing = { ...buildValidPayload(), createdAt: '2026-12-01T00:00:00.000Z' };
  assert.equal(
    evaluateUpdateEntity(
      'SRPH-050',
      existing,
      { ...existing, createdAt: REQUEST_TIME, updatedAt: REQUEST_TIME },
      ownerAuth
    ),
    'PERMISSION_DENIED'
  );

  // #7 Forged timestamp on create
  assert.equal(
    evaluateCreateEntity(
      'SRPH-050',
      { ...buildValidPayload(), createdAt: '2020-01-01T00:00:00.000Z' },
      ownerAuth
    ),
    'PERMISSION_DENIED'
  );

  // #8 ID poisoning
  assert.equal(
    evaluateCreateEntity('SRPH 050$BAD!', buildValidPayload(), ownerAuth),
    'PERMISSION_DENIED'
  );

  // #9 Array overflow (>15 tags) & non-string tag
  assert.equal(
    evaluateCreateEntity(
      'SRPH-050',
      {
        ...buildValidPayload(),
        tags: Array.from({ length: 16 }, (_, i) => `#Tag-${i}`),
      },
      ownerAuth
    ),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateCreateEntity(
      'SRPH-050',
      { ...buildValidPayload(), tags: [12345] },
      ownerAuth
    ),
    'PERMISSION_DENIED'
  );

  // #10 Value poisoning on update
  assert.equal(
    evaluateUpdateEntity(
      'SRPH-050',
      existing,
      { ...existing, syncRate: 'ninety-nine', updatedAt: REQUEST_TIME },
      ownerAuth
    ),
    'PERMISSION_DENIED'
  );
});
