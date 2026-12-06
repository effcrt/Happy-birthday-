import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const VALID_TRANSITIONS = ['fade', 'zoom', 'slide-right', 'slide-left', 'blur'];
const OWNER_EMAIL = 'facebookmd522@gmail.com';

function handleFirestoreError(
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
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

function clampStr(value: unknown, maxLen: number, fallback = ''): string {
  const s = typeof value === 'string' ? value : fallback;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function sanitizeReasons(items: unknown) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, 10).map((item: any) => ({
    icon: clampStr(item?.icon, 80, 'fa-solid fa-heart'),
    title: clampStr(item?.title, 120, 'Special Reason'),
    description: clampStr(item?.description, 400, '')
  }));
}

function sanitizePillars(items: unknown) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, 6).map((item: any) => ({
    kicker: clampStr(item?.kicker, 100, 'Story'),
    title: clampStr(item?.title, 120, 'Friendship Chapter'),
    description: clampStr(item?.description, 500, '')
  }));
}

function sanitizeTimeline(items: unknown) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, 12).map((item: any) => ({
    year: clampStr(item?.year, 100, 'Chapter'),
    title: clampStr(item?.title, 120, 'Memory'),
    description: clampStr(item?.description, 500, '')
  }));
}

function sanitizeQuotes(items: unknown) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, 12).map((item: any) => ({
    text: clampStr(item?.text, 400, ''),
    author: clampStr(item?.author, 120, '')
  }));
}

function sanitizePhoto(photo: any, index: number, ownerUid: string, existingCreatedAt: any) {
  const tr = VALID_TRANSITIONS.includes(photo?.transition) ? photo.transition : 'fade';
  return {
    ownerUid,
    order: Math.min(50, Math.max(0, Math.floor(index))),
    src: clampStr(
      photo?.src,
      450000,
      './src/assets/images/keepsake_velvet_bouquet_1796537338391.jpg'
    ),
    title: clampStr(photo?.title, 120, `Memory ${index + 1}`),
    dateLabel: clampStr(photo?.dateLabel, 120, 'Keepsake Frame'),
    message: clampStr(photo?.message, 500, ''),
    transition: tr,
    createdAt: existingCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  };
}

function sanitizeScratchPhoto(item: any, index: number, ownerUid: string, existingCreatedAt: any) {
  return {
    ownerUid,
    order: Math.min(20, Math.max(0, Math.floor(index))),
    src: clampStr(
      item?.src,
      450000,
      './src/assets/images/keepsake_gift_box_1796537338647.jpg'
    ),
    title: clampStr(item?.title, 120, `Secret Surprise ${index + 1}`),
    caption: clampStr(item?.caption, 300, ''),
    createdAt: existingCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  };
}

let currentUser: User | null = auth.currentUser;
const authListeners: Array<(info: { signedIn: boolean; isOwner: boolean; email: string | null }) => void> = [];

function getUserSummary(user: User | null) {
  const email = user?.email || null;
  const isOwner = Boolean(user && user.emailVerified && email === OWNER_EMAIL);
  return {
    signedIn: Boolean(user),
    isOwner,
    email
  };
}

function notifyAuthListeners() {
  const summary = getUserSummary(currentUser);
  authListeners.forEach((cb) => {
    try {
      cb(summary);
    } catch {
      // ignore listener errors
    }
  });
}

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  notifyAuthListeners();
});

async function signInOwner() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  currentUser = cred.user;
  notifyAuthListeners();
  return getUserSummary(currentUser);
}

async function signOutOwner() {
  await signOut(auth);
  currentUser = null;
  notifyAuthListeners();
}

async function loadPublicConfig() {
  const configRef = doc(db, 'site_config', 'main');
  let configSnap;
  try {
    configSnap = await getDoc(configRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_config/main');
  }

  let photosSnap;
  try {
    const photosQuery = query(
      collection(db, 'photos'),
      where('order', '>=', 0),
      where('order', '<=', 50),
      orderBy('order', 'asc'),
      limit(25)
    );
    photosSnap = await getDocs(photosQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'photos');
  }

  let scratchSnap;
  try {
    const scratchQuery = query(
      collection(db, 'scratch_photos'),
      where('order', '>=', 0),
      where('order', '<=', 20),
      orderBy('order', 'asc'),
      limit(12)
    );
    scratchSnap = await getDocs(scratchQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'scratch_photos');
  }

  if (!configSnap.exists() && photosSnap.empty && scratchSnap.empty) {
    return null;
  }

  const data = configSnap.exists() ? configSnap.data() : {};
  let customAudioUrl = typeof data.musicCustomUrl === 'string' ? data.musicCustomUrl : '';

  if (customAudioUrl === '__cloud_audio__') {
    try {
      const mediaSnap = await getDoc(doc(db, 'site_media', 'custom_audio'));
      if (mediaSnap.exists()) {
        customAudioUrl = String(mediaSnap.data().dataUrl || '');
      } else {
        customAudioUrl = '';
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'site_media/custom_audio');
    }
  }

  const photos = photosSnap.docs.map((d) => {
    const p = d.data();
    return {
      src: String(p.src || ''),
      title: String(p.title || ''),
      dateLabel: String(p.dateLabel || ''),
      message: String(p.message || ''),
      transition: String(p.transition || 'fade')
    };
  });

  const scratchPhotos = scratchSnap.docs.map((d) => {
    const s = d.data();
    return {
      src: String(s.src || ''),
      title: String(s.title || ''),
      caption: String(s.caption || '')
    };
  });

  const merged: Record<string, any> = {};
  if (configSnap.exists()) {
    merged.name = data.name;
    merged.relationship = data.relationship;
    merged.birthdayDate = data.birthdayDate;
    merged.mainGreeting = data.mainGreeting;
    merged.secondaryGreeting = data.secondaryGreeting;
    merged.theme = data.theme;
    merged.calendarNote = data.calendarNote;
    merged.storyIntro = data.storyIntro;
    merged.letter = data.letter;
    merged.music = {
      trackTitle: data.musicTrackTitle || 'Happy Birthday (Music Box)',
      customAudioUrl
    };
    merged.finale = {
      title: data.finaleTitle,
      subtitle: data.finaleSubtitle,
      message: data.finaleMessage,
      photo: data.finalePhoto,
      backdropPhoto: data.finaleBackdropPhoto,
      frameCaption: data.finaleFrameCaption
    };
    if (Array.isArray(data.reasons)) merged.reasons = data.reasons;
    if (Array.isArray(data.storyPillars)) merged.storyPillars = data.storyPillars;
    if (Array.isArray(data.timeline)) merged.timeline = data.timeline;
    if (Array.isArray(data.quotes)) merged.quotes = data.quotes;
  }

  if (photos.length > 0) {
    merged.photos = photos;
  }
  if (scratchPhotos.length > 0) {
    merged.scratchPhotos = scratchPhotos;
  }

  return merged;
}

async function savePublicConfig(cfg: any) {
  if (!auth.currentUser) {
    await signInOwner();
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error('AUTH_REQUIRED');
  }
  if (!user.emailVerified || user.email !== OWNER_EMAIL) {
    throw new Error('OWNER_ONLY');
  }

  let musicCustomUrl = String(cfg?.music?.customAudioUrl || '').trim();
  const audioRef = doc(db, 'site_media', 'custom_audio');

  if (musicCustomUrl.startsWith('data:audio/')) {
    if (musicCustomUrl.length > 740000) {
      throw new Error('AUDIO_TOO_LARGE');
    }
    const mimeMatch = musicCustomUrl.match(/^data:([^;]+);/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'audio/mpeg';
    let existingMediaSnap;
    try {
      existingMediaSnap = await getDoc(audioRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'site_media/custom_audio');
    }
    const existingMediaData = existingMediaSnap.exists() ? existingMediaSnap.data() : null;
    try {
      await setDoc(audioRef, {
        ownerUid: existingMediaData?.ownerUid || user.uid,
        mimeType: clampStr(mimeType, 80, 'audio/mpeg'),
        dataUrl: musicCustomUrl,
        createdAt: existingMediaData?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'site_media/custom_audio');
    }
    musicCustomUrl = '__cloud_audio__';
  } else {
    musicCustomUrl = clampStr(musicCustomUrl, 1000, '');
  }

  const configRef = doc(db, 'site_config', 'main');
  let existingConfigSnap;
  try {
    existingConfigSnap = await getDoc(configRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_config/main');
  }
  const existingConfig = existingConfigSnap.exists() ? existingConfigSnap.data() : null;
  const ownerUid = existingConfig?.ownerUid || user.uid;

  const sitePayload = {
    ownerUid,
    name: clampStr(cfg?.name, 80, 'MITU') || 'MITU',
    relationship: clampStr(cfg?.relationship, 80, 'Female Best Friend'),
    birthdayDate: clampStr(cfg?.birthdayDate, 60, '8 December 2026') || '8 December 2026',
    mainGreeting: clampStr(cfg?.mainGreeting, 160, 'HAPPY BIRTHDAY MITU!') || 'HAPPY BIRTHDAY MITU!',
    secondaryGreeting: clampStr(cfg?.secondaryGreeting, 300, ''),
    theme: cfg?.theme === 'light' ? 'light' : 'dark',
    calendarNote: clampStr(cfg?.calendarNote, 240, ''),
    storyIntro: clampStr(cfg?.storyIntro, 600, ''),
    letter: clampStr(cfg?.letter, 4000, ''),
    musicTrackTitle: clampStr(cfg?.music?.trackTitle, 120, 'Happy Birthday (Music Box)'),
    musicCustomUrl,
    finaleTitle: clampStr(cfg?.finale?.title, 160, 'HAPPY BIRTHDAY MITU'),
    finaleSubtitle: clampStr(cfg?.finale?.subtitle, 260, ''),
    finaleMessage: clampStr(cfg?.finale?.message, 600, ''),
    finalePhoto: clampStr(
      cfg?.finale?.photo,
      350000,
      './src/assets/images/keepsake_velvet_bouquet_1796537338391.jpg'
    ),
    finaleBackdropPhoto: clampStr(
      cfg?.finale?.backdropPhoto,
      1000,
      './src/assets/images/keepsake_finale_fireworks_1796537339379.jpg'
    ),
    finaleFrameCaption: clampStr(cfg?.finale?.frameCaption, 300, ''),
    reasons: sanitizeReasons(cfg?.reasons),
    storyPillars: sanitizePillars(cfg?.storyPillars),
    timeline: sanitizeTimeline(cfg?.timeline),
    quotes: sanitizeQuotes(cfg?.quotes),
    createdAt: existingConfig?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(configRef, sitePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/main');
  }

  let existingPhotosSnap;
  try {
    const q = query(
      collection(db, 'photos'),
      where('order', '>=', 0),
      where('order', '<=', 50),
      orderBy('order', 'asc'),
      limit(25)
    );
    existingPhotosSnap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'photos');
  }

  const existingById = new Map<string, any>();
  existingPhotosSnap.docs.forEach((d) => {
    existingById.set(d.id, d.data());
  });

  const nextPhotos = Array.isArray(cfg?.photos) ? cfg.photos.slice(0, 25) : [];
  for (let i = 0; i < nextPhotos.length; i++) {
    const id = `photo_${i}`;
    const prev = existingById.get(id);
    const payload = sanitizePhoto(
      nextPhotos[i],
      i,
      prev?.ownerUid || ownerUid,
      prev?.createdAt || null
    );
    try {
      await setDoc(doc(db, 'photos', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `photos/${id}`);
    }
    existingById.delete(id);
  }

  for (const staleId of existingById.keys()) {
    try {
      await deleteDoc(doc(db, 'photos', staleId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `photos/${staleId}`);
    }
  }

  let existingScratchSnap;
  try {
    const sq = query(
      collection(db, 'scratch_photos'),
      where('order', '>=', 0),
      where('order', '<=', 20),
      orderBy('order', 'asc'),
      limit(12)
    );
    existingScratchSnap = await getDocs(sq);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'scratch_photos');
  }

  const existingScratchById = new Map<string, any>();
  existingScratchSnap.docs.forEach((d) => {
    existingScratchById.set(d.id, d.data());
  });

  const nextScratch = Array.isArray(cfg?.scratchPhotos) ? cfg.scratchPhotos.slice(0, 12) : [];
  for (let i = 0; i < nextScratch.length; i++) {
    const sid = `scratch_${i}`;
    const prev = existingScratchById.get(sid);
    const payload = sanitizeScratchPhoto(
      nextScratch[i],
      i,
      prev?.ownerUid || ownerUid,
      prev?.createdAt || null
    );
    try {
      await setDoc(doc(db, 'scratch_photos', sid), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `scratch_photos/${sid}`);
    }
    existingScratchById.delete(sid);
  }

  for (const staleSid of existingScratchById.keys()) {
    try {
      await deleteDoc(doc(db, 'scratch_photos', staleSid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `scratch_photos/${staleSid}`);
    }
  }
}

async function resetPublicConfig() {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || user.email !== OWNER_EMAIL) {
    return false;
  }

  try {
    await deleteDoc(doc(db, 'site_config', 'main'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'site_config/main');
  }

  try {
    await deleteDoc(doc(db, 'site_media', 'custom_audio'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'site_media/custom_audio');
  }

  try {
    const q = query(
      collection(db, 'photos'),
      where('order', '>=', 0),
      where('order', '<=', 50),
      orderBy('order', 'asc'),
      limit(25)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      await deleteDoc(doc(db, 'photos', d.id));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'photos');
  }

  try {
    const sq = query(
      collection(db, 'scratch_photos'),
      where('order', '>=', 0),
      where('order', '<=', 20),
      orderBy('order', 'asc'),
      limit(12)
    );
    const sSnap = await getDocs(sq);
    for (const d of sSnap.docs) {
      await deleteDoc(doc(db, 'scratch_photos', d.id));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'scratch_photos');
  }

  return true;
}

const cloudStore = {
  loadPublicConfig,
  savePublicConfig,
  resetPublicConfig,
  signInOwner,
  signOutOwner,
  getAuthState: () => getUserSummary(currentUser),
  onAuthChange: (cb: (info: { signedIn: boolean; isOwner: boolean; email: string | null }) => void) => {
    authListeners.push(cb);
    cb(getUserSummary(currentUser));
  }
};

(window as any).MituCloudStore = cloudStore;
if (typeof (window as any).MituOnCloudReady === 'function') {
  (window as any).MituOnCloudReady(cloudStore);
}
