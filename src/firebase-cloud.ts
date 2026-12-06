import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  deleteDoc,
  collection,
  serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const VALID_TRANSITIONS = ['fade', 'zoom', 'slide-right', 'slide-left', 'blur'];

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline or connecting...');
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

function sanitizePhoto(photo: any, index: number, existingCreatedAt: any) {
  const tr = VALID_TRANSITIONS.includes(photo?.transition) ? photo.transition : 'fade';
  return {
    order: Math.min(50, Math.max(0, Math.floor(index))),
    src: clampStr(
      photo?.src,
      750000,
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

function sanitizeScratchPhoto(item: any, index: number, existingCreatedAt: any) {
  return {
    order: Math.min(20, Math.max(0, Math.floor(index))),
    src: clampStr(
      item?.src,
      750000,
      './src/assets/images/keepsake_gift_box_1796537338647.jpg'
    ),
    title: clampStr(item?.title, 120, `Secret Surprise ${index + 1}`),
    caption: clampStr(item?.caption, 300, ''),
    createdAt: existingCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  };
}

async function loadPublicConfig() {
  const configRef = doc(db, 'site_config', 'main');
  let configSnap = null;
  try {
    configSnap = await getDoc(configRef);
  } catch (error) {
    console.warn('Could not read site_config/main from Firestore:', error);
  }

  let photosDocs: any[] = [];
  try {
    const photosSnap = await getDocs(collection(db, 'photos'));
    photosDocs = photosSnap.docs;
  } catch (error) {
    console.warn('Could not read photos collection from Firestore:', error);
  }

  let scratchDocs: any[] = [];
  try {
    const scratchSnap = await getDocs(collection(db, 'scratch_photos'));
    scratchDocs = scratchSnap.docs;
  } catch (error) {
    console.warn('Could not read scratch_photos collection from Firestore:', error);
  }

  const data: Record<string, any> = configSnap && configSnap.exists() ? (configSnap.data() || {}) : {};
  const hasConfig = Boolean(configSnap && configSnap.exists());
  if (!hasConfig && photosDocs.length === 0 && scratchDocs.length === 0) {
    return null;
  }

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
      console.warn('Could not read site_media/custom_audio from Firestore:', error);
    }
  }

  const photos = photosDocs
    .map((d) => {
      const p = d.data();
      return {
        order: typeof p.order === 'number' ? p.order : 0,
        src: String(p.src || ''),
        title: String(p.title || ''),
        dateLabel: String(p.dateLabel || ''),
        message: String(p.message || ''),
        transition: String(p.transition || 'fade')
      };
    })
    .sort((a, b) => a.order - b.order)
    .map((p) => ({
      src: p.src,
      title: p.title,
      dateLabel: p.dateLabel,
      message: p.message,
      transition: p.transition
    }));

  const scratchPhotos = scratchDocs
    .map((d) => {
      const s = d.data();
      return {
        order: typeof s.order === 'number' ? s.order : 0,
        src: String(s.src || ''),
        title: String(s.title || ''),
        caption: String(s.caption || '')
      };
    })
    .sort((a, b) => a.order - b.order)
    .map((s) => ({
      src: s.src,
      title: s.title,
      caption: s.caption
    }));

  const merged: Record<string, any> = {};
  if (hasConfig) {
    if (data.name) merged.name = data.name;
    if (data.relationship) merged.relationship = data.relationship;
    if (data.birthdayDate) merged.birthdayDate = data.birthdayDate;
    if (data.mainGreeting) merged.mainGreeting = data.mainGreeting;
    if (data.secondaryGreeting) merged.secondaryGreeting = data.secondaryGreeting;
    if (data.theme) merged.theme = data.theme;
    if (data.calendarNote) merged.calendarNote = data.calendarNote;
    if (data.storyIntro) merged.storyIntro = data.storyIntro;
    if (data.letter) merged.letter = data.letter;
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
  let musicCustomUrl = String(cfg?.music?.customAudioUrl || '').trim();
  const audioRef = doc(db, 'site_media', 'custom_audio');

  if (musicCustomUrl.startsWith('data:audio/')) {
    if (musicCustomUrl.length > 800000) {
      throw new Error('AUDIO_TOO_LARGE');
    }
    const mimeMatch = musicCustomUrl.match(/^data:([^;]+);/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'audio/mpeg';
    let existingMediaSnap;
    try {
      existingMediaSnap = await getDoc(audioRef);
    } catch {
      // ignore
    }
    const existingMediaData = existingMediaSnap?.exists() ? existingMediaSnap.data() : null;
    await setDoc(audioRef, {
      mimeType: clampStr(mimeType, 80, 'audio/mpeg'),
      dataUrl: musicCustomUrl,
      createdAt: existingMediaData?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    musicCustomUrl = '__cloud_audio__';
  } else {
    musicCustomUrl = clampStr(musicCustomUrl, 2000, '');
  }

  const configRef = doc(db, 'site_config', 'main');
  let existingConfigSnap;
  try {
    existingConfigSnap = await getDoc(configRef);
  } catch {
    // ignore
  }
  const existingConfig = existingConfigSnap?.exists() ? existingConfigSnap.data() : null;

  const sitePayload = {
    name: clampStr(cfg?.name, 80, 'MITU') || 'MITU',
    relationship: clampStr(cfg?.relationship, 80, 'Female Best Friend'),
    birthdayDate: clampStr(cfg?.birthdayDate, 60, '8 December 2026') || '8 December 2026',
    mainGreeting: clampStr(cfg?.mainGreeting, 160, 'HAPPY BIRTHDAY MITU!') || 'HAPPY BIRTHDAY MITU!',
    secondaryGreeting: clampStr(cfg?.secondaryGreeting, 300, ''),
    theme: cfg?.theme === 'light' ? 'light' : 'dark',
    calendarNote: clampStr(cfg?.calendarNote, 240, ''),
    storyIntro: clampStr(cfg?.storyIntro, 600, ''),
    letter: clampStr(cfg?.letter, 6000, ''),
    musicTrackTitle: clampStr(cfg?.music?.trackTitle, 120, 'Happy Birthday (Music Box)'),
    musicCustomUrl,
    finaleTitle: clampStr(cfg?.finale?.title, 160, 'HAPPY BIRTHDAY MITU'),
    finaleSubtitle: clampStr(cfg?.finale?.subtitle, 260, ''),
    finaleMessage: clampStr(cfg?.finale?.message, 600, ''),
    finalePhoto: clampStr(
      cfg?.finale?.photo,
      750000,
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

  await setDoc(configRef, sitePayload);

  let existingPhotosSnap;
  try {
    existingPhotosSnap = await getDocs(collection(db, 'photos'));
  } catch (error) {
    console.warn('Could not read existing photos:', error);
  }

  const existingById = new Map<string, any>();
  if (existingPhotosSnap) {
    existingPhotosSnap.docs.forEach((d) => {
      existingById.set(d.id, d.data());
    });
  }

  const nextPhotos = Array.isArray(cfg?.photos) ? cfg.photos.slice(0, 30) : [];
  for (let i = 0; i < nextPhotos.length; i++) {
    const id = `photo_${i}`;
    const prev = existingById.get(id);
    const payload = sanitizePhoto(
      nextPhotos[i],
      i,
      prev?.createdAt || null
    );
    await setDoc(doc(db, 'photos', id), payload);
    existingById.delete(id);
  }

  for (const staleId of existingById.keys()) {
    try {
      await deleteDoc(doc(db, 'photos', staleId));
    } catch {
      // ignore
    }
  }

  let existingScratchSnap;
  try {
    existingScratchSnap = await getDocs(collection(db, 'scratch_photos'));
  } catch (error) {
    console.warn('Could not read existing scratch photos:', error);
  }

  const existingScratchById = new Map<string, any>();
  if (existingScratchSnap) {
    existingScratchSnap.docs.forEach((d) => {
      existingScratchById.set(d.id, d.data());
    });
  }

  const nextScratch = Array.isArray(cfg?.scratchPhotos) ? cfg.scratchPhotos.slice(0, 20) : [];
  for (let i = 0; i < nextScratch.length; i++) {
    const sid = `scratch_${i}`;
    const prev = existingScratchById.get(sid);
    const payload = sanitizeScratchPhoto(
      nextScratch[i],
      i,
      prev?.createdAt || null
    );
    await setDoc(doc(db, 'scratch_photos', sid), payload);
    existingScratchById.delete(sid);
  }

  for (const staleSid of existingScratchById.keys()) {
    try {
      await deleteDoc(doc(db, 'scratch_photos', staleSid));
    } catch {
      // ignore
    }
  }
}

async function resetPublicConfig() {
  try {
    await deleteDoc(doc(db, 'site_config', 'main'));
  } catch {
    // ignore
  }

  try {
    await deleteDoc(doc(db, 'site_media', 'custom_audio'));
  } catch {
    // ignore
  }

  try {
    const snap = await getDocs(collection(db, 'photos'));
    for (const d of snap.docs) {
      await deleteDoc(doc(db, 'photos', d.id));
    }
  } catch {
    // ignore
  }

  try {
    const sSnap = await getDocs(collection(db, 'scratch_photos'));
    for (const d of sSnap.docs) {
      await deleteDoc(doc(db, 'scratch_photos', d.id));
    }
  } catch {
    // ignore
  }

  return true;
}

const authListeners: Array<(info: { signedIn: boolean; isOwner: boolean; email: string | null }) => void> = [];

const cloudStore = {
  loadPublicConfig,
  savePublicConfig,
  resetPublicConfig,
  signInOwner: async () => ({ signedIn: true, isOwner: true, email: 'Owner' }),
  signOutOwner: async () => {},
  getAuthState: () => ({ signedIn: true, isOwner: true, email: 'Owner' }),
  onAuthChange: (cb: (info: { signedIn: boolean; isOwner: boolean; email: string | null }) => void) => {
    authListeners.push(cb);
    cb({ signedIn: true, isOwner: true, email: 'Owner' });
  }
};

if (typeof window !== 'undefined') {
  (window as any).MituCloudStore = cloudStore;
  if (typeof (window as any).MituOnCloudReady === 'function') {
    (window as any).MituOnCloudReady(cloudStore);
  }
}

export default cloudStore;
