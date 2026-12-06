import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { Entity, EntityDraft, SiteConfig } from '../types';
import { clampInt, sanitizeDisplayImageUrl, sanitizeHttpsUrl } from '../utils/archiveLogic';

export const OWNER_EMAIL = 'qtieu9473@gmail.com';

export const firebaseApp =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

export const db = getFirestore(
  firebaseApp,
  firebaseConfig.firestoreDatabaseId
);

export const auth = getAuth(firebaseApp);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate connection to Firestore on boot
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export function isVerifiedOwnerUser(user: User | null | undefined): boolean {
  if (!user) return false;
  return Boolean(
    user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === OWNER_EMAIL.toLowerCase()
  );
}

export function subscribeAuthState(
  callback: (state: { authReady: boolean; user: User | null; isOwner: boolean }) => void
) {
  return onAuthStateChanged(auth, (user) => {
    callback({
      authReady: true,
      user,
      isOwner: isVerifiedOwnerUser(user),
    });
  });
}

export async function signInWithGoogleOwner(): Promise<{ user: User; isOwner: boolean }> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  const isOwner = isVerifiedOwnerUser(result.user);

  // Register owner UID in /admins/{uid} if verified owner and not yet recorded
  if (isOwner) {
    const adminPath = `admins/${result.user.uid}`;
    try {
      const snap = await getDoc(doc(db, 'admins', result.user.uid));
      if (!snap.exists()) {
        await setDoc(doc(db, 'admins', result.user.uid), {
          uid: result.user.uid,
          role: 'owner',
          createdAt: serverTimestamp(),
        });
      }
    } catch {
      // Bootstrapped email check in rules already grants owner access
      void adminPath;
    }
  }

  return { user: result.user, isOwner };
}

export async function signOutOwner(): Promise<void> {
  await auth.signOut();
}

export function toFirestoreEntityDocId(displayId: string): string {
  const cleaned = displayId.replace(/^#+/, '').replace(/[^a-zA-Z0-9_-]/g, '-');
  return cleaned.slice(0, 120) || `SRPH-${Date.now()}`;
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

export function parseEntityDoc(raw: Record<string, unknown>): Entity {
  return {
    id: String(raw.id || '#SRPH-000'),
    name: String(raw.name || ''),
    jpSubtitle: typeof raw.jpSubtitle === 'string' ? raw.jpSubtitle : undefined,
    mode: raw.mode === 'LIMINAL // OPW' ? 'LIMINAL // OPW' : 'VESSEL // 1:1',
    anomalyClass:
      raw.anomalyClass === 'Seraphic' || raw.anomalyClass === 'Euclid' || raw.anomalyClass === 'Safe'
        ? raw.anomalyClass
        : 'Euclid',
    syncRate: typeof raw.syncRate === 'number' ? raw.syncRate : 90,
    tagline: String(raw.tagline || ''),
    appearance: String(raw.appearance || ''),
    personality: String(raw.personality || ''),
    lore: String(raw.lore || ''),
    greeting: String(raw.greeting || ''),
    secretThought: typeof raw.secretThought === 'string' ? raw.secretThought : undefined,
    author: String(raw.author || 'ĐIỂN_QUAN'),
    coordinates: String(raw.coordinates || '35.7101° B · 139.8107° Đ'),
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : ['#Chí-Thiên'],
    avatarUrl: sanitizeDisplayImageUrl(typeof raw.avatarUrl === 'string' ? raw.avatarUrl : undefined),
    avatarPosX: typeof raw.avatarPosX === 'number' ? clampInt(raw.avatarPosX, 0, 100, 50) : undefined,
    avatarPosY: typeof raw.avatarPosY === 'number' ? clampInt(raw.avatarPosY, 0, 100, 50) : undefined,
    avatarScale:
      typeof raw.avatarScale === 'number' ? clampInt(raw.avatarScale, 100, 250, 100) : undefined,
    avatarFit: raw.avatarFit === 'contain' ? 'contain' : raw.avatarFit === 'cover' ? 'cover' : undefined,
    videoUrl: typeof raw.videoUrl === 'string' ? raw.videoUrl : undefined,
    aiStudioUrl: sanitizeHttpsUrl(typeof raw.aiStudioUrl === 'string' ? raw.aiStudioUrl : undefined),
    guideDocUrl: sanitizeHttpsUrl(typeof raw.guideDocUrl === 'string' ? raw.guideDocUrl : undefined),
    svgArtVariant:
      raw.svgArtVariant === 'chrome-signage' ||
      raw.svgArtVariant === 'klein-wings' ||
      raw.svgArtVariant === 'riso-ophanim' ||
      raw.svgArtVariant === 'ocular-semaphore' ||
      raw.svgArtVariant === 'pole-labyrinth' ||
      raw.svgArtVariant === 'seraph-sigil'
        ? raw.svgArtVariant
        : undefined,
    isPublished: raw.isPublished !== false,
    ownerId: typeof raw.ownerId === 'string' ? raw.ownerId : undefined,
    createdAt: timestampToIso(raw.createdAt),
    updatedAt: timestampToIso(raw.updatedAt),
  };
}

function clampStr(str: string, min: number, max: number, fallback: string): string {
  const trimmed = str.trim();
  const base = trimmed.length >= min ? trimmed : fallback;
  return base.slice(0, max);
}

function buildSanitizedEntityFields(
  entityIdCode: string,
  draft: EntityDraft,
  coordinates: string,
  forUpdate = false
): Record<string, unknown> {
  const safeId = /^#[A-Z0-9-]+$/.test(entityIdCode.toUpperCase())
    ? entityIdCode.toUpperCase().slice(0, 24)
    : '#SRPH-050';

  const safeTags = (draft.tags || [])
    .map((t) => String(t).trim().slice(0, 40))
    .filter((t) => t.length >= 2)
    .slice(0, 15);

  const payload: Record<string, unknown> = {
    id: safeId,
    name: clampStr(draft.name, 2, 120, 'Thực Thể Vô Danh'),
    mode: draft.mode === 'LIMINAL // OPW' ? 'LIMINAL // OPW' : 'VESSEL // 1:1',
    anomalyClass:
      draft.anomalyClass === 'Seraphic' || draft.anomalyClass === 'Safe'
        ? draft.anomalyClass
        : 'Euclid',
    syncRate: Math.max(0, Math.min(100, Math.round(Number(draft.syncRate) || 90))),
    tagline: clampStr(draft.tagline, 6, 280, 'Tín hiệu dị thường dưới mạng lưới điện trụ.'),
    appearance: clampStr(
      draft.appearance,
      2,
      1200,
      'Chưa xác định hình tướng vật lý dưới lưới điện cao thế.'
    ),
    personality: clampStr(
      draft.personality,
      2,
      1200,
      'Tĩnh tại, trầm mặc, quan sát từ tầng dây trên cao.'
    ),
    lore: clampStr(
      draft.lore,
      15,
      4000,
      'Hồ sơ lưu trữ thực thể xuất hiện tại giao điểm mộng cảnh và biển báo hoàng hôn.'
    ),
    greeting: clampStr(
      draft.greeting,
      10,
      3000,
      'Tín hiệu đồng điệu vừa mở. Ngươi bước qua vạch sơn trắng để tìm điều gì?'
    ),
    author: clampStr(draft.author, 2, 60, 'ĐIỂN_QUAN'),
    coordinates: clampStr(coordinates, 3, 60, '35.7101° B · 139.8107° Đ'),
    tags: safeTags.length > 0 ? safeTags : ['#Chí-Thiên'],
    isPublished: true,
  };

  if (draft.jpSubtitle && draft.jpSubtitle.trim().length >= 1) {
    payload.jpSubtitle = draft.jpSubtitle.trim().slice(0, 120);
  } else if (forUpdate) {
    payload.jpSubtitle = deleteField();
  }

  if (draft.secretThought && draft.secretThought.trim().length >= 4) {
    payload.secretThought = draft.secretThought.trim().slice(0, 800);
  } else if (forUpdate) {
    payload.secretThought = deleteField();
  }

  const cleanAvatarUrl = sanitizeDisplayImageUrl(draft.avatarUrl);
  if (cleanAvatarUrl) {
    payload.avatarUrl = cleanAvatarUrl;
  } else if (forUpdate && !draft.avatarUrl) {
    payload.avatarUrl = deleteField();
  }

  payload.avatarPosX = clampInt(draft.avatarPosX, 0, 100, 50);
  payload.avatarPosY = clampInt(draft.avatarPosY, 0, 100, 50);
  payload.avatarScale = clampInt(draft.avatarScale, 100, 250, 100);
  payload.avatarFit = draft.avatarFit === 'contain' ? 'contain' : 'cover';

  if (
    draft.videoUrl &&
    draft.videoUrl.trim().length >= 1 &&
    draft.videoUrl.trim().length <= 2048 &&
    !draft.videoUrl.startsWith('data:')
  ) {
    payload.videoUrl = draft.videoUrl.trim();
  } else if (forUpdate && !draft.videoUrl) {
    payload.videoUrl = deleteField();
  }

  const cleanAiStudioUrl = sanitizeHttpsUrl(draft.aiStudioUrl);
  if (cleanAiStudioUrl) {
    payload.aiStudioUrl = cleanAiStudioUrl;
  } else if (forUpdate) {
    payload.aiStudioUrl = deleteField();
  }

  const cleanGuideDocUrl = sanitizeHttpsUrl(draft.guideDocUrl);
  if (cleanGuideDocUrl) {
    payload.guideDocUrl = cleanGuideDocUrl;
  } else if (forUpdate) {
    payload.guideDocUrl = deleteField();
  }

  if (
    draft.svgArtVariant === 'chrome-signage' ||
    draft.svgArtVariant === 'klein-wings' ||
    draft.svgArtVariant === 'riso-ophanim' ||
    draft.svgArtVariant === 'ocular-semaphore' ||
    draft.svgArtVariant === 'pole-labyrinth' ||
    draft.svgArtVariant === 'seraph-sigil'
  ) {
    payload.svgArtVariant = draft.svgArtVariant;
  } else if (forUpdate) {
    payload.svgArtVariant = deleteField();
  }

  return payload;
}

export function subscribePublicArchive(
  onEntities: (entities: Entity[] | null) => void,
  onSiteConfig: (config: SiteConfig | null) => void
): () => void {
  const entitiesPath = 'entities';
  const entitiesQuery = query(
    collection(db, entitiesPath),
    where('isPublished', '==', true),
    limit(50)
  );

  const unsubEntities = onSnapshot(
    entitiesQuery,
    (snapshot) => {
      if (snapshot.empty) {
        onEntities(null);
        return;
      }
      const list = snapshot.docs.map((d) => parseEntityDoc(d.data() as Record<string, unknown>));
      list.sort((a, b) => b.id.localeCompare(a.id));
      onEntities(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, entitiesPath);
    }
  );

  const configPath = 'siteConfig/main';
  const unsubConfig = onSnapshot(
    doc(db, 'siteConfig', 'main'),
    (snap) => {
      if (!snap.exists()) {
        onSiteConfig(null);
        return;
      }
      const d = snap.data() as Record<string, unknown>;
      onSiteConfig({
        brandTitle: String(d.brandTitle || ''),
        brandSubtitle: String(d.brandSubtitle || ''),
        gateHeadline: String(d.gateHeadline || ''),
        gateSubtext: String(d.gateSubtext || ''),
        gateButtonLabel: String(d.gateButtonLabel || ''),
        heroHeadline: String(d.heroHeadline || ''),
        heroDescription: String(d.heroDescription || ''),
        footerNote: String(d.footerNote || ''),
        defaultTheme:
          d.defaultTheme === 'midnight' || d.defaultTheme === 'risograph'
            ? d.defaultTheme
            : 'daylight',
        bgmPreset:
          d.bgmPreset === 'dusk-organ' || d.bgmPreset === 'rain-wire'
            ? d.bgmPreset
            : 'seraphic-chime',
        bgmVolume: typeof d.bgmVolume === 'number' ? d.bgmVolume : 45,
        customTags: Array.isArray(d.customTags) ? d.customTags.map(String) : [],
        guideDocUrl: sanitizeHttpsUrl(typeof d.guideDocUrl === 'string' ? d.guideDocUrl : undefined),
        aiStudioUrl: sanitizeHttpsUrl(typeof d.aiStudioUrl === 'string' ? d.aiStudioUrl : undefined),
        gateDisplayImageUrl: sanitizeDisplayImageUrl(
          typeof d.gateDisplayImageUrl === 'string' ? d.gateDisplayImageUrl : undefined
        ),
        gateDisplayPosX:
          typeof d.gateDisplayPosX === 'number' ? clampInt(d.gateDisplayPosX, 0, 100, 50) : undefined,
        gateDisplayPosY:
          typeof d.gateDisplayPosY === 'number' ? clampInt(d.gateDisplayPosY, 0, 100, 50) : undefined,
        gateDisplayScale:
          typeof d.gateDisplayScale === 'number'
            ? clampInt(d.gateDisplayScale, 100, 250, 100)
            : undefined,
        heroDisplayImageUrl: sanitizeDisplayImageUrl(
          typeof d.heroDisplayImageUrl === 'string' ? d.heroDisplayImageUrl : undefined
        ),
        heroDisplayPosX:
          typeof d.heroDisplayPosX === 'number' ? clampInt(d.heroDisplayPosX, 0, 100, 50) : undefined,
        heroDisplayPosY:
          typeof d.heroDisplayPosY === 'number' ? clampInt(d.heroDisplayPosY, 0, 100, 50) : undefined,
        heroDisplayScale:
          typeof d.heroDisplayScale === 'number'
            ? clampInt(d.heroDisplayScale, 100, 250, 100)
            : undefined,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, configPath);
    }
  );

  return () => {
    unsubEntities();
    unsubConfig();
  };
}

export async function saveEntityToCloud(
  displayId: string,
  draft: EntityDraft,
  coordinates: string,
  isExistingUpdate: boolean
): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedOwnerUser(user) || !user) {
    throw new Error('Chỉ Chủ Sở Hữu mới có quyền đăng tải hoặc chỉnh sửa nhân vật.');
  }

  const docId = toFirestoreEntityDocId(displayId);
  const path = `entities/${docId}`;
  const docRef = doc(db, 'entities', docId);
  try {
    const existingSnap = isExistingUpdate ? await getDoc(docRef) : null;
    if (existingSnap && existingSnap.exists()) {
      const updateFields = buildSanitizedEntityFields(displayId, draft, coordinates, true);
      await updateDoc(docRef, {
        ...updateFields,
        ownerId: existingSnap.data().ownerId,
        createdAt: existingSnap.data().createdAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      const createFields = buildSanitizedEntityFields(displayId, draft, coordinates, false);
      await setDoc(docRef, {
        ...createFields,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExistingUpdate ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteEntityFromCloud(displayId: string): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedOwnerUser(user)) {
    throw new Error('Chỉ Chủ Sở Hữu mới có quyền xóa nhân vật.');
  }
  const docId = toFirestoreEntityDocId(displayId);
  const path = `entities/${docId}`;
  try {
    await deleteDoc(doc(db, 'entities', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSiteConfigToCloud(config: SiteConfig): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedOwnerUser(user) || !user) {
    throw new Error('Chỉ Chủ Sở Hữu mới có quyền chỉnh sửa cấu hình trang web.');
  }

  const path = 'siteConfig/main';
  const docRef = doc(db, 'siteConfig', 'main');
  const safeTags = (config.customTags || [])
    .map((t) => String(t).trim().slice(0, 40))
    .filter((t) => t.length >= 2)
    .slice(0, 60);

  const sanitized = {
    brandTitle: clampStr(config.brandTitle, 2, 80, 'ĐIỆN TRỤ · CHÍ THIÊN'),
    brandSubtitle: clampStr(
      config.brandSubtitle,
      2,
      160,
      'Thông Hành Yết Thị · Mộng Cảnh Điện Trụ Lưu Trữ Quán'
    ),
    gateHeadline: clampStr(
      config.gateHeadline,
      4,
      180,
      'Tầng Mây Thứ Bảy Dưới Lưới Điện Hoàng Hôn'
    ),
    gateSubtext: clampStr(
      config.gateSubtext,
      10,
      600,
      'Lưu trữ quán cá nhân ghi chép các thực thể Chí Thiên sáu cánh, biển báo bạc lỏng và những ga tàu lơ lửng ngoài rìa thực tại.'
    ),
    gateButtonLabel: clampStr(config.gateButtonLabel, 2, 60, 'Bước Vào Lưu Trữ Quán'),
    heroHeadline: clampStr(
      config.heroHeadline,
      4,
      180,
      'Dưới Sáu Đôi Cánh Cao Thế & Biển Báo Chạng Vạng'
    ),
    heroDescription: clampStr(
      config.heroDescription,
      10,
      600,
      'Không gian lưu trữ hồ sơ nhân vật đối thoại đơn thể và cõi giới mở siêu thực. Nơi tiếng ngân đường dây điện hòa cùng thánh ca của những thiên sứ canh giữ ngã tư vắng.'
    ),
    footerNote: clampStr(
      config.footerNote,
      4,
      200,
      'ĐIỆN TRỤ · CHÍ THIÊN — Bản quyền hồ sơ & thế giới thuộc Chủ Sở Hữu Lưu Trữ Quán.'
    ),
    defaultTheme:
      config.defaultTheme === 'midnight' || config.defaultTheme === 'risograph'
        ? config.defaultTheme
        : 'daylight',
    bgmPreset:
      config.bgmPreset === 'dusk-organ' || config.bgmPreset === 'rain-wire'
        ? config.bgmPreset
        : 'seraphic-chime',
    bgmVolume: Math.max(0, Math.min(100, Math.round(Number(config.bgmVolume) || 45))),
    customTags: safeTags.length > 0 ? safeTags : ['#Chí-Thiên'],
  };

  const cleanGuideDocUrl = sanitizeHttpsUrl(config.guideDocUrl);
  const cleanAiStudioUrl = sanitizeHttpsUrl(config.aiStudioUrl);
  const cleanGateImg = sanitizeDisplayImageUrl(config.gateDisplayImageUrl);
  const cleanHeroImg = sanitizeDisplayImageUrl(config.heroDisplayImageUrl);

  const gatePosX = clampInt(config.gateDisplayPosX, 0, 100, 50);
  const gatePosY = clampInt(config.gateDisplayPosY, 0, 100, 50);
  const gateScale = clampInt(config.gateDisplayScale, 100, 250, 100);

  const heroPosX = clampInt(config.heroDisplayPosX, 0, 100, 50);
  const heroPosY = clampInt(config.heroDisplayPosY, 0, 100, 50);
  const heroScale = clampInt(config.heroDisplayScale, 100, 250, 100);

  const createSanitized: Record<string, unknown> = {
    ...sanitized,
    ...(cleanGuideDocUrl ? { guideDocUrl: cleanGuideDocUrl } : {}),
    ...(cleanAiStudioUrl ? { aiStudioUrl: cleanAiStudioUrl } : {}),
    ...(cleanGateImg ? { gateDisplayImageUrl: cleanGateImg } : {}),
    gateDisplayPosX: gatePosX,
    gateDisplayPosY: gatePosY,
    gateDisplayScale: gateScale,
    ...(cleanHeroImg ? { heroDisplayImageUrl: cleanHeroImg } : {}),
    heroDisplayPosX: heroPosX,
    heroDisplayPosY: heroPosY,
    heroDisplayScale: heroScale,
  };

  const updateSanitized: Record<string, unknown> = {
    ...sanitized,
    guideDocUrl: cleanGuideDocUrl ?? deleteField(),
    aiStudioUrl: cleanAiStudioUrl ?? deleteField(),
    gateDisplayImageUrl: cleanGateImg ?? deleteField(),
    gateDisplayPosX: gatePosX,
    gateDisplayPosY: gatePosY,
    gateDisplayScale: gateScale,
    heroDisplayImageUrl: cleanHeroImg ?? deleteField(),
    heroDisplayPosX: heroPosX,
    heroDisplayPosY: heroPosY,
    heroDisplayScale: heroScale,
  };

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      await updateDoc(docRef, {
        ...updateSanitized,
        ownerId: snap.data().ownerId,
        createdAt: snap.data().createdAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...createSanitized,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncEntityTagUpdatesToCloud(affectedEntities: Entity[]): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedOwnerUser(user) || !user) {
    throw new Error('Chỉ Chủ Sở Hữu mới có quyền chỉnh sửa hoặc xóa nhãn phân loại.');
  }
  if (affectedEntities.length === 0) return;

  const batchPath = 'entities (tag sync batch)';
  try {
    const batch = writeBatch(db);
    let queued = 0;

    for (const ent of affectedEntities) {
      const docId = toFirestoreEntityDocId(ent.id);
      const ref = doc(db, 'entities', docId);
      const snap = await getDoc(ref);
      if (!snap.exists()) continue;

      const safeTags = (ent.tags || [])
        .map((t) => String(t).trim().slice(0, 40))
        .filter((t) => t.length >= 2)
        .slice(0, 15);

      batch.update(ref, {
        tags: safeTags.length > 0 ? safeTags : ['#Chí-Thiên'],
        updatedAt: serverTimestamp(),
      });
      queued += 1;
    }

    if (queued > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, batchPath);
  }
}

export async function seedInitialArchiveToCloud(
  seedEntities: Entity[],
  defaultConfig: SiteConfig
): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedOwnerUser(user) || !user) {
    throw new Error('Chỉ Chủ Sở Hữu mới có quyền khởi tạo dữ liệu gốc lên đám mây.');
  }

  const batchPath = 'entities (seed batch)';
  try {
    const batch = writeBatch(db);
    for (const ent of seedEntities.slice(0, 10)) {
      const docId = toFirestoreEntityDocId(ent.id);
      const ref = doc(db, 'entities', docId);
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        const fields = buildSanitizedEntityFields(
          ent.id,
          {
            name: ent.name,
            jpSubtitle: ent.jpSubtitle,
            mode: ent.mode,
            anomalyClass: ent.anomalyClass,
            syncRate: ent.syncRate,
            tagline: ent.tagline,
            appearance: ent.appearance,
            personality: ent.personality,
            lore: ent.lore,
            greeting: ent.greeting,
            secretThought: ent.secretThought,
            author: ent.author,
            tags: ent.tags,
            avatarUrl: ent.avatarUrl,
            videoUrl: ent.videoUrl,
            aiStudioUrl: ent.aiStudioUrl,
            guideDocUrl: ent.guideDocUrl,
            svgArtVariant: ent.svgArtVariant,
          },
          ent.coordinates
        );
        batch.set(ref, {
          ...fields,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
    await saveSiteConfigToCloud(defaultConfig);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, batchPath);
  }
}
