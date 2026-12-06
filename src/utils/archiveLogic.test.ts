import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countTagUsage,
  DEFAULT_PRESET_TAGS,
  deleteTagAcrossArchive,
  filterEntities,
  formatAnomalyLabel,
  formatModeLabel,
  formatModeShortBadge,
  formatModeSubLabel,
  generateEntityId,
  getDisplayImageStyle,
  isValidOptionalHttpsUrl,
  mergeCustomTags,
  normalizeDisplaySettings,
  normalizeTag,
  renameTagAcrossArchive,
  sanitizeDisplayImageUrl,
  sanitizeHttpsUrl,
  TWILIGHT_BROADCAST_EVENTS,
  validateEntityDraft,
  validateSiteLinks,
} from './archiveLogic';
import { SEED_ENTITIES } from '../data/seedEntities';

test('normalizeTag preserves Vietnamese diacritics and adds single leading #', () => {
  assert.equal(normalizeTag('Chí Thiên'), '#Chí-Thiên');
  assert.equal(normalizeTag('###Điện Trụ 66kV!'), '#Điện-Trụ-66kV');
  assert.equal(normalizeTag('   '), '');
});

test('mergeCustomTags deduplicates case-insensitively while preserving Vietnamese display case', () => {
  const merged = mergeCustomTags(['#Chí-Thiên', '#Điện-Trụ'], ['chí thiên', 'Hư Không']);
  assert.deepEqual(merged, ['#Chí-Thiên', '#Điện-Trụ', '#Hư-Không']);
});

test('renameTagAcrossArchive and deleteTagAcrossArchive update tag catalog and entities safely', () => {
  const sampleEntities = [
    { ...SEED_ENTITIES[0], tags: ['#Chí-Thiên', '#Điện-Trụ'] },
    { ...SEED_ENTITIES[1], tags: ['#Biển-Báo'] },
  ];
  const sampleTags = ['#Chí-Thiên', '#Điện-Trụ', '#Biển-Báo'];

  assert.equal(countTagUsage(sampleEntities, '#chí-thiên'), 1);
  assert.equal(countTagUsage(sampleEntities, '#Biển-Báo'), 1);

  // Rename existing tag to new name
  const renamed = renameTagAcrossArchive(sampleTags, sampleEntities, '#Điện-Trụ', 'Cột Điện 00');
  assert.equal(renamed.ok, true);
  assert.equal(renamed.normalizedNewTag, '#Cột-Điện-00');
  assert.deepEqual(renamed.nextTags, ['#Chí-Thiên', '#Cột-Điện-00', '#Biển-Báo']);
  assert.equal(renamed.affectedEntities.length, 1);
  assert.deepEqual(renamed.nextEntities[0].tags, ['#Chí-Thiên', '#Cột-Điện-00']);

  // Merge rename into existing tag deduplicates cleanly
  const mergedRename = renameTagAcrossArchive(sampleTags, sampleEntities, '#Điện-Trụ', '#Chí-Thiên');
  assert.equal(mergedRename.ok, true);
  assert.deepEqual(mergedRename.nextTags, ['#Chí-Thiên', '#Biển-Báo']);
  assert.deepEqual(mergedRename.nextEntities[0].tags, ['#Chí-Thiên']);

  // Reject empty or identical rename
  assert.equal(renameTagAcrossArchive(sampleTags, sampleEntities, '#Biển-Báo', '   ').ok, false);
  assert.equal(renameTagAcrossArchive(sampleTags, sampleEntities, '#Biển-Báo', '#Biển-Báo').ok, false);

  // Delete tag removes from catalog and gives fallback tag to single-tag entity
  const deleted = deleteTagAcrossArchive(sampleTags, sampleEntities, '#Biển-Báo');
  assert.equal(deleted.ok, true);
  assert.deepEqual(deleted.nextTags, ['#Chí-Thiên', '#Điện-Trụ']);
  assert.equal(deleted.affectedEntities.length, 1);
  assert.deepEqual(deleted.nextEntities[1].tags, ['#Chí-Thiên']);

  // Refuse deleting the very last tag in the archive
  const lastTagBlocked = deleteTagAcrossArchive(['#Chí-Thiên'], sampleEntities, '#Chí-Thiên');
  assert.equal(lastTagBlocked.ok, false);
  assert.ok(lastTagBlocked.error);
});

test('Custom lore terminology helpers return expected Vietnamese and sub-label strings', () => {
  assert.equal(formatModeLabel('VESSEL // 1:1'), 'Tần Số Đơn · Dư Ảnh');
  assert.equal(formatModeLabel('LIMINAL // OPW'), 'Vùng Nhiễu Sóng · Mộng Cảnh Mở');
  assert.equal(formatModeShortBadge('VESSEL // 1:1'), 'TẦN SỐ ĐƠN');
  assert.equal(formatModeShortBadge('LIMINAL // OPW'), 'VÙNG NHIỄU SÓNG');
  assert.equal(formatModeSubLabel('VESSEL // 1:1'), 'SOLO ECHO // 単一波長');
  assert.equal(formatModeSubLabel('LIMINAL // OPW'), 'GLITCH REALM // 異常領域');
  assert.equal(formatAnomalyLabel('Seraphic'), 'Chí Thiên');
  assert.equal(formatAnomalyLabel('Euclid'), 'Biến Dị');
  assert.equal(formatAnomalyLabel('Safe'), 'Tĩnh Lặng');
  assert.ok(TWILIGHT_BROADCAST_EVENTS.length >= 3);
});

test('filterEntities filters by mode, anomalyFilter, multi-tags, and Vietnamese search terms', () => {
  const vessels = filterEntities(SEED_ENTITIES, {
    modeTab: 'VESSEL // 1:1',
    searchQuery: '',
    selectedTags: [],
  });
  assert.equal(vessels.length, 5);

  const seraphicOnly = filterEntities(SEED_ENTITIES, {
    modeTab: 'ALL',
    anomalyFilter: 'Seraphic',
    searchQuery: '',
    selectedTags: [],
  });
  assert.ok(seraphicOnly.length >= 3);
  assert.ok(seraphicOnly.every((e) => e.anomalyClass === 'Seraphic'));

  const seraphicPoles = filterEntities(SEED_ENTITIES, {
    modeTab: 'ALL',
    searchQuery: 'Chí Thiên',
    selectedTags: ['#Điện-Trụ'],
  });
  assert.ok(seraphicPoles.length >= 2);
  assert.ok(seraphicPoles.some((e) => e.id === '#SRPH-042'));
});

test('generateEntityId increments sequentially above highest existing #SRPH-NNN', () => {
  const nextId = generateEntityId(SEED_ENTITIES);
  assert.equal(nextId, '#SRPH-050');
});

test('sanitizeHttpsUrl and validateSiteLinks enforce strict https:// URLs and reject javascript:/http:', () => {
  assert.equal(
    sanitizeHttpsUrl('  https://docs.google.com/document/d/abc123/edit  '),
    'https://docs.google.com/document/d/abc123/edit'
  );
  assert.equal(sanitizeHttpsUrl('https://aistudio.google.com/prompts/123'), 'https://aistudio.google.com/prompts/123');
  assert.equal(sanitizeHttpsUrl('http://insecure.example.com'), undefined);
  assert.equal(sanitizeHttpsUrl('javascript:alert(1)'), undefined);
  assert.equal(sanitizeHttpsUrl('   '), undefined);
  assert.equal(isValidOptionalHttpsUrl(''), true);
  assert.equal(isValidOptionalHttpsUrl('https://aistudio.google.com/'), true);
  assert.equal(isValidOptionalHttpsUrl('ftp://bad.link'), false);

  const badLinks = validateSiteLinks({
    guideDocUrl: 'javascript:void(0)',
    aiStudioUrl: 'http://aistudio.google.com',
    gateDisplayImageUrl: 'javascript:evil()',
    heroDisplayImageUrl: '/assets/aistudio/banned.jpg',
  });
  assert.equal(badLinks.valid, false);
  assert.ok(badLinks.errors.guideDocUrl);
  assert.ok(badLinks.errors.aiStudioUrl);
  assert.ok(badLinks.errors.gateDisplayImageUrl);
  assert.ok(badLinks.errors.heroDisplayImageUrl);

  const goodLinks = validateSiteLinks({
    guideDocUrl: 'https://docs.google.com/document/d/demo/view',
    aiStudioUrl: 'https://aistudio.google.com/prompts/new_chat',
    gateDisplayImageUrl: '/src/assets/images/original_seraph_klein_lineart_1796485223900.jpg',
    heroDisplayImageUrl: 'https://example.com/banner.webp',
  });
  assert.equal(goodLinks.valid, true);
});

test('normalizeDisplaySettings, getDisplayImageStyle, and sanitizeDisplayImageUrl clamp values safely', () => {
  assert.deepEqual(normalizeDisplaySettings({ posX: -20, posY: 140, scale: 320, fit: 'contain' }), {
    posX: 0,
    posY: 100,
    scale: 250,
    fit: 'contain',
  });
  assert.deepEqual(normalizeDisplaySettings({}), {
    posX: 50,
    posY: 50,
    scale: 100,
    fit: 'cover',
  });

  const zoomedStyle = getDisplayImageStyle({ posX: 35, posY: 20, scale: 140, fit: 'cover' });
  assert.equal(zoomedStyle.objectFit, 'cover');
  assert.equal(zoomedStyle.objectPosition, '35% 20%');
  assert.equal(zoomedStyle.transformOrigin, '35% 20%');
  assert.equal(zoomedStyle.transform, 'scale(1.40)');

  const defaultStyle = getDisplayImageStyle({ posX: 50, posY: 50, scale: 100, fit: 'cover' });
  assert.equal(defaultStyle.transform, undefined);

  assert.equal(
    sanitizeDisplayImageUrl('/src/assets/images/seraph_powerline_angel_1796480209295.jpg'),
    '/src/assets/images/seraph_powerline_angel_1796480209295.jpg'
  );
  assert.equal(sanitizeDisplayImageUrl('/assets/aistudio/foo.jpg'), undefined);
  assert.equal(sanitizeDisplayImageUrl('https://cdn.example.com/portrait.png'), 'https://cdn.example.com/portrait.png');

  const validWebpDataUrl = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
  assert.equal(sanitizeDisplayImageUrl(validWebpDataUrl), validWebpDataUrl);
  assert.equal(sanitizeDisplayImageUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='), undefined);
  assert.equal(sanitizeDisplayImageUrl('data:text/html;base64,PHNjcmlwdD48L3NjcmlwdD4='), undefined);
  assert.equal(sanitizeDisplayImageUrl('data:image/png;base64,' + 'A'.repeat(360000)), undefined);
});

test('validateEntityDraft enforces blueprint min/max character limits and optional HTTPS URLs', () => {
  const invalid = validateEntityDraft({
    name: 'A',
    tagline: 'Ngắn',
    lore: 'Quá ngắn',
    greeting: 'Chào',
    secretThought: 'abc',
    aiStudioUrl: 'javascript:alert(1)',
    guideDocUrl: 'not-a-url',
    tags: [],
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.tagline);
  assert.ok(invalid.errors.lore);
  assert.ok(invalid.errors.greeting);
  assert.ok(invalid.errors.secretThought);
  assert.ok(invalid.errors.aiStudioUrl);
  assert.ok(invalid.errors.guideDocUrl);
  assert.ok(invalid.errors.tags);

  const valid = validateEntityDraft({
    name: 'Lục Dực Thiên Sứ',
    tagline: 'Thực thể canh giữ biển báo chạng vạng nơi sân ga.',
    lore: 'Một thực thể siêu thực xuất hiện trên đỉnh cột điện bê tông mỗi chiều hoàng hôn.',
    greeting: 'Ánh chiều ngưng đọng trên vạch sơn trắng, ngươi đến tìm ký ức nào?',
    secretThought: 'Tiếng bước chân này quen thuộc như mùa hạ năm 1999.',
    aiStudioUrl: 'https://aistudio.google.com/prompts/seraph-06',
    guideDocUrl: 'https://docs.google.com/document/d/guide-seraph-06/edit',
    tags: [DEFAULT_PRESET_TAGS[0]],
  });
  assert.equal(valid.valid, true);
});
