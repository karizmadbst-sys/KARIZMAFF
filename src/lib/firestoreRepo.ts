import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  AccountCheckRecord,
  FreeFireAccountResult,
  SavedAccountRecord,
  UserProfileRecord,
} from '../types/account';
import { FREE_FIRE_MIN_UNIX } from './age';
import { db, handleFirestoreError, OperationType } from './firebase';

// Validation constants synced verbatim with firebase-blueprint.json & firestore.rules
export const PLAYER_UID_PATTERN = /^[0-9]{5,15}$/;
const REGION_PATTERN = /^[A-Z0-9_]{1,16}$/;
const MAX_NICKNAME = 100;
const MAX_PROVIDER = 64;
const MAX_NOTE = 200;
const MAX_DISPLAY_NAME = 120;
const MAX_EMAIL = 254;
const MAX_PHOTO_URL = 500;

function sanitizeRegion(region: string): string {
  const cleaned = region.toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 16);
  return REGION_PATTERN.test(cleaned) ? cleaned : 'UNKNOWN';
}

function sanitizeLevel(level: number | null | undefined): number {
  if (typeof level !== 'number' || !Number.isFinite(level)) return 0;
  return Math.max(0, Math.min(200, Math.floor(level)));
}

function sanitizeCreationPair(account: FreeFireAccountResult): {
  createAtUnix: number;
  creationDateAvailable: boolean;
} {
  const raw = account.createAtUnix;
  if (
    account.creationDateAvailable &&
    typeof raw === 'number' &&
    Number.isFinite(raw) &&
    raw >= FREE_FIRE_MIN_UNIX &&
    raw <= 2147483647
  ) {
    return { createAtUnix: Math.floor(raw), creationDateAvailable: true };
  }
  return { createAtUnix: 0, creationDateAvailable: false };
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'seconds' in val) {
    const secs = Number((val as { seconds: unknown }).seconds);
    if (Number.isFinite(secs)) return secs * 1000;
  }
  return 0;
}

export async function ensureUserProfile(
  user: User,
  preferredLang: 'en' | 'ar',
): Promise<UserProfileRecord> {
  const docPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = (user.displayName || '').trim().slice(0, MAX_DISPLAY_NAME);
  const email = (user.email || '').trim().slice(0, MAX_EMAIL);
  const photoURL = (user.photoURL || '').trim().slice(0, MAX_PHOTO_URL);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        photoURL,
        preferredLang,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
    return { uid: user.uid, displayName, email, photoURL, preferredLang };
  }

  const existing = snap.data();
  const storedLang: 'en' | 'ar' = existing.preferredLang === 'ar' ? 'ar' : 'en';
  if (
    existing.displayName !== displayName ||
    existing.photoURL !== photoURL ||
    existing.email !== email
  ) {
    try {
      await updateDoc(ref, {
        displayName,
        email,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }

  return {
    uid: user.uid,
    displayName,
    email,
    photoURL,
    preferredLang: storedLang,
  };
}

export async function updateUserPreferredLang(
  userId: string,
  preferredLang: 'en' | 'ar',
): Promise<void> {
  const docPath = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      preferredLang,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function recordAccountCheck(
  userId: string,
  account: FreeFireAccountResult,
): Promise<string> {
  if (!PLAYER_UID_PATTERN.test(account.uid)) {
    throw new Error('Invalid player UID format.');
  }
  const checkId = `chk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const docPath = `users/${userId}/checks/${checkId}`;
  const { createAtUnix, creationDateAvailable } = sanitizeCreationPair(account);

  try {
    await setDoc(doc(db, 'users', userId, 'checks', checkId), {
      ownerId: userId,
      playerUid: account.uid,
      nickname: (account.nickname || 'Unknown').trim().slice(0, MAX_NICKNAME),
      level: sanitizeLevel(account.level),
      region: sanitizeRegion(account.region),
      createAtUnix,
      creationDateAvailable,
      providerName: (account.provider || 'unknown').trim().slice(0, MAX_PROVIDER),
      checkedAt: serverTimestamp(),
    });
    return checkId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function listAccountChecks(
  userId: string,
  maxItems = 30,
): Promise<AccountCheckRecord[]> {
  const colPath = `users/${userId}/checks`;
  try {
    const q = query(
      collection(db, 'users', userId, 'checks'),
      where('ownerId', '==', userId),
      limit(Math.min(50, Math.max(1, maxItems))),
    );
    const snapshot = await getDocs(q);
    const rows: AccountCheckRecord[] = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        playerUid: String(data.playerUid || ''),
        nickname: String(data.nickname || 'Unknown'),
        level: Number(data.level || 0),
        region: String(data.region || 'UNKNOWN'),
        createAtUnix: Number(data.createAtUnix || 0),
        creationDateAvailable: Boolean(data.creationDateAvailable),
        providerName: String(data.providerName || ''),
        checkedAtMs: timestampToMs(data.checkedAt),
      };
    });
    return rows.sort((a, b) => b.checkedAtMs - a.checkedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteAccountCheck(userId: string, checkId: string): Promise<void> {
  const docPath = `users/${userId}/checks/${checkId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'checks', checkId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function saveAccountBookmark(
  userId: string,
  account: FreeFireAccountResult,
  note: string,
): Promise<void> {
  if (!PLAYER_UID_PATTERN.test(account.uid)) {
    throw new Error('Invalid player UID format.');
  }
  const docPath = `users/${userId}/savedAccounts/${account.uid}`;
  const ref = doc(db, 'users', userId, 'savedAccounts', account.uid);
  const { createAtUnix, creationDateAvailable } = sanitizeCreationPair(account);
  const safeNickname = (account.nickname || 'Unknown').trim().slice(0, MAX_NICKNAME);
  const safeRegion = sanitizeRegion(account.region);
  const safeLevel = sanitizeLevel(account.level);
  const safeProvider = (account.provider || 'unknown').trim().slice(0, MAX_PROVIDER);
  const safeNote = note.trim().slice(0, MAX_NOTE);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(ref, {
        ownerId: userId,
        playerUid: account.uid,
        nickname: safeNickname,
        level: safeLevel,
        region: safeRegion,
        createAtUnix,
        creationDateAvailable,
        providerName: safeProvider,
        note: safeNote,
        savedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
    return;
  }

  try {
    await updateDoc(ref, {
      nickname: safeNickname,
      level: safeLevel,
      region: safeRegion,
      createAtUnix,
      creationDateAvailable,
      providerName: safeProvider,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function updateSavedAccountNote(
  userId: string,
  playerUid: string,
  note: string,
): Promise<void> {
  const docPath = `users/${userId}/savedAccounts/${playerUid}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'savedAccounts', playerUid), {
      note: note.trim().slice(0, MAX_NOTE),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function listSavedAccounts(
  userId: string,
  maxItems = 50,
): Promise<SavedAccountRecord[]> {
  const colPath = `users/${userId}/savedAccounts`;
  try {
    const q = query(
      collection(db, 'users', userId, 'savedAccounts'),
      where('ownerId', '==', userId),
      limit(Math.min(50, Math.max(1, maxItems))),
    );
    const snapshot = await getDocs(q);
    const rows: SavedAccountRecord[] = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        playerUid: String(data.playerUid || ''),
        nickname: String(data.nickname || 'Unknown'),
        level: Number(data.level || 0),
        region: String(data.region || 'UNKNOWN'),
        createAtUnix: Number(data.createAtUnix || 0),
        creationDateAvailable: Boolean(data.creationDateAvailable),
        providerName: String(data.providerName || ''),
        note: String(data.note || ''),
        savedAtMs: timestampToMs(data.savedAt),
        updatedAtMs: timestampToMs(data.updatedAt),
      };
    });
    return rows.sort((a, b) => b.savedAtMs - a.savedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteSavedAccount(
  userId: string,
  playerUid: string,
): Promise<void> {
  const docPath = `users/${userId}/savedAccounts/${playerUid}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'savedAccounts', playerUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
