import { initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore, collection, doc, setDoc, deleteDoc, getDocFromServer, serverTimestamp } from 'firebase/firestore';
import { connectAuthEmulator, getAuth } from 'firebase/auth';

export const localArena = import.meta.env.DEV && import.meta.env.MODE === 'arena';

const firebaseConfig = localArena ? {
  projectId: 'demo-electro-arena',
  apiKey: 'demo-key',
  appId: 'demo-electro-arena',
  databaseURL: undefined,
} : {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
if (localArena) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
const isRtdbTimeSyncEnabled = !localArena && import.meta.env.VITE_ENABLE_RTDB_TIME_SYNC === 'true';

// ─── Server Clock Sync ────────────────────────────────────────────
let _serverOffset = 0;
let _offsetReady = false;
let _offsetInitStarted = false;

export async function initServerTimeOffset(): Promise<void> {
  if (_offsetReady || _offsetInitStarted) return;
  _offsetInitStarted = true;

  if (!isRtdbTimeSyncEnabled) {
    _offsetReady = true;
    return;
  }

  if (!firebaseConfig.databaseURL) {
    console.warn('[SYNC] No RTDB URL configured. Falling back to local clock.');
    _offsetReady = true;
    return;
  }

  try {
    const { getDatabase, ref, onValue } = await import('firebase/database');
    const offsetRef = ref(getDatabase(app), '.info/serverTimeOffset');
    onValue(
      offsetRef,
      (snap) => {
        const offset = snap.val();
        if (typeof offset === 'number') {
          _serverOffset = offset;
        }
        _offsetReady = true;
      },
      (error) => {
        console.warn('[SYNC] Failed to read server time offset. Falling back to local clock.', error);
        _offsetReady = true;
      }
    );
  } catch (error) {
    console.warn('[SYNC] Server time sync init failed. Falling back to local clock.', error);
    _offsetReady = true;
  }
}

/** Returns local time adjusted by the Firebase server offset. */
// Sample the shared clock once in the lobby when RTDB sync is disabled.
let sampled = false;
export async function syncBarClock() {
  if (sampled || isRtdbTimeSyncEnabled || localArena) return;
  sampled = true;
  const ref = doc(collection(db, '_timeSync'));
  const start = Date.now();
  try {
    await setDoc(ref, { time: serverTimestamp() });
    const ack = Date.now();
    const stamp = (await getDocFromServer(ref)).data()?.time?.toMillis();
    if (Number.isFinite(stamp) && ack - start < 3000) _serverOffset = stamp - (start + ack) / 2;
  } catch {
    sampled = false;
  } finally {
    await deleteDoc(ref).catch(() => undefined);
  }
}

export function serverNow(): number {
  return Date.now() + _serverOffset;
}

export function isServerTimeReady(): boolean {
  return _offsetReady;
}
