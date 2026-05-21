import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseClient';

const photoCache = new Map();

export function getCachedProfilePhoto(userId) {
  if (!userId || !photoCache.has(userId)) return undefined;
  return photoCache.get(userId);
}

export function setCachedProfilePhoto(userId, photoURL) {
  if (!userId) return;
  photoCache.set(userId, photoURL || null);
}

export function clearProfilePhotoCache(userId) {
  if (userId) photoCache.delete(userId);
  else photoCache.clear();
}

export async function fetchProfilePhoto(userId) {
  if (!userId) return null;
  if (photoCache.has(userId)) return photoCache.get(userId);

  try {
    const snap = await getDoc(doc(db, 'user_profiles', userId));
    const url = snap.exists() ? snap.data()?.photoURL || null : null;
    photoCache.set(userId, url);
    return url;
  } catch (e) {
    console.error('Error fetching profile photo:', e);
    photoCache.set(userId, null);
    return null;
  }
}

/** Current user's photo: Auth profile first, then Firestore. */
export async function resolveAuthorPhoto(user) {
  if (!user?.uid) return null;
  if (user.photoURL) {
    setCachedProfilePhoto(user.uid, user.photoURL);
    return user.photoURL;
  }
  return fetchProfilePhoto(user.uid);
}

export function getDisplayInitial(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return '؟';
  return trimmed.charAt(0);
}
