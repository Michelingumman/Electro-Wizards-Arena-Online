import { signInAnonymously } from 'firebase/auth';
import { Bytes, doc, getDoc, onSnapshot, runTransaction } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { move, newNight, type Night, type Move } from './game';

// Invite-only preview. Room keys stay in the URL fragment. Never use a two-digit
// code as a key or put a photo in a normal (publicly readable) arena lobby.
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
export type Session = { room: string; key: CryptoKey; uid: string };
function reference(s: Session, photo?: string) {
  return doc(db, 'parties', 'bastu-' + s.room + (photo ? '-picture-' + photo : ''));
}
export async function connect(token: string): Promise<Session> {
  if (!/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(token))
    throw Error('Länken är ofullständig. Be om hela inbjudan.');
  const [room, secret] = token.split('.');
  const key = await crypto.subtle.importKey(
    'raw',
    Uint8Array.from(secret.match(/../g)!, (str) => parseInt(str, 16)),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  );
  await auth.authStateReady();
  return { room, key, uid: (auth.currentUser ?? (await signInAnonymously(auth)).user).uid };
}

type Package = { iv: Bytes; box: Bytes };
async function seal(s: Session, id: string, plain: string): Promise<Package> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const box = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(id) },
    s.key,
    encoder.encode(plain),
  );
  return { iv: Bytes.fromUint8Array(iv), box: Bytes.fromUint8Array(new Uint8Array(box)) };
}
async function open(s: Session, id: string, data: Package) {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(data.iv.toUint8Array()), additionalData: encoder.encode(id) },
    s.key,
    new Uint8Array(data.box.toUint8Array()),
  );
  return decoder.decode(plain);
}
export async function create(name: string) {
  const token =
    hex(crypto.getRandomValues(new Uint8Array(16))) + '.' + hex(crypto.getRandomValues(new Uint8Array(32)));
  const s = await connect(token);
  const ref = reference(s);
  const sealed = await seal(s, ref.id, JSON.stringify(newNight(s.uid, name)));
  await runTransaction(db, async (tx) => {
    if ((await tx.get(ref)).exists()) throw Error('Försök igen.');
    tx.set(ref, sealed);
  });
  return token;
}
export function subscribe(s: Session, update: (value: Night) => void, failed: (msg: string) => void) {
  const ref = reference(s);
  let latest = 0;
  const off = onSnapshot(
    ref,
    (snap) => {
      const seq = ++latest;
      if (!snap.exists()) return failed('Kvällen finns inte längre.');
      open(s, ref.id, snap.data() as Package)
        .then((value) => {
          if (latest === seq) update(JSON.parse(value));
        })
        .catch(() => {
          if (latest === seq) failed('Kunde inte öppna kvällen. Kontrollera inbjudan.');
        });
    },
    () => failed('Tappade anslutningen. Öppna länken igen.'),
  );
  return () => {
    latest++;
    off();
  };
}

export async function save(s: Session, a: Move) {
  const ref = reference(s);
  const picture = a.type === 'post' && a.image ? reference(s, a.id) : null;
  const upload = picture && a.type === 'post' ? await seal(s, picture.id, a.image!) : null;
  await runTransaction(
    db,
    async (tx) => {
      const data = (await tx.get(ref)).data();
      if (!data) throw Error('Kvällen är stängd.');
      const n: Night = JSON.parse(await open(s, ref.id, data as Package));
      const previous = n.album.filter((p) => p.photo);
      move(n, s.uid, a);
      for (const p of previous) {
        if (a.type === 'close' || !n.album.some((next) => next.id === p.id)) tx.delete(reference(s, p.id));
      }
      if (a.type === 'close') {
        tx.delete(ref);
        return;
      }
      if (picture && upload) tx.set(picture, upload);
      tx.set(ref, await seal(s, ref.id, JSON.stringify(n)));
    },
    { maxAttempts: 9 },
  );
}

export async function picture(s: Session, id: string) {
  const ref = reference(s, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw Error('Bilden är borta.');
  const value = await open(s, ref.id, snap.data() as Package);
  if (!value.startsWith('data:image/jpeg;base64,')) throw Error('Okänd bild.');
  return value;
}

// Re-encode pixels only. Never transfer the original file, its name or EXIF.
export async function thumbnail(file: File) {
  if (file.size > 20_000_000) throw Error('Välj en bild under 20 MB.');
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 600 / Math.max(img.naturalWidth, img.naturalHeight));
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.78, 0.62, 0.44, 0.28]) {
      const url = canvas.toDataURL('image/jpeg', quality);
      if (url.startsWith('data:image/jpeg;base64,') && url.length < 155000) return url;
    }
  } finally {
    URL.revokeObjectURL(src);
  }
  throw Error('Välj en mindre bild.');
}
