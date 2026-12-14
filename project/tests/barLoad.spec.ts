import { test, expect } from '@playwright/test';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, signInAnonymously } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDocFromServer,
  getFirestore,
  setDoc,
} from 'firebase/firestore';
import { balance } from '../src/bar/teams';
import { startBar, play, allVoted } from '../src/bar/engine';
import { readVotes, submitVote } from '../src/bar/ballots';

test('Bar – 30 separate authenticated Firebase clients vote together in the emulator', async () => {
  const game = crypto.randomUUID();
  const apps = Array.from({ length: 30 }, (_, i) =>
    initializeApp({ projectId: 'demo-electro-arena', apiKey: 'demo', appId: 'demo' }, game + i),
  );
  try {
    const users = await Promise.all(
      apps.map(async (app, n) => {
        const auth = getAuth(app);
        connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
        const db = getFirestore(app);
        connectFirestoreEmulator(db, '127.0.0.1', 8080);
        const id = (await signInAnonymously(auth)).user.uid;
        return { id, name: 'Guest ' + n, ref: doc(db, 'parties', 'load-' + game) };
      }),
    );
    const s = balance(users, 6),
      b = startBar(s, Date.now());
    const ref = users[0].ref;
    await setDoc(ref, { bar: b, barVotes: [] });
    await Promise.all(
      users.map((u, k) => submitVote(u.ref, b, s, u.id, k % 2 ? 'Fråga ' + k + '?' : '', Date.now())),
    );
    const notes = (await getDocFromServer(ref)).data()!.barVotes;
    expect(notes).toHaveLength(30);
    readVotes(b, s, notes);
    play(b, s, users, users[0].id, true, { type: 'tick' }, Date.now());
    expect(b.letters).toHaveLength(3);
    play(b, s, users, users[0].id, true, { type: 'force' }, Date.now());
    await setDoc(ref, { bar: b, barVotes: [] });
    const t = Date.now();
    await Promise.all(users.map((u, k) => submitVote(u.ref, b, s, u.id, k % 4, Date.now())));
    const data = (await getDocFromServer(ref)).data()!;
    expect(Date.now() - t).toBeLessThan(10000);
    expect(data.barVotes).toHaveLength(30);
    const first = data.barVotes[0];
    readVotes(b, s, [
      { ...first, phase: 'old' },
      ...data.barVotes,
      { ...first, value: (first.value + 1) % 4 },
    ]);
    expect(allVoted(b, s)).toBe(true);
    for (const [k, user] of users.entries()) expect(b.teams[k % 6].votes[user.id]).toBe(k % 4);
    play(b, s, users, users[0].id, true, { type: 'tick' }, Date.now());
    expect(b.stage).toBe('talk');
    play(b, s, users, users[0].id, true, { type: 'tick' }, b.since + 31000);
    play(b, s, users, users[0].id, true, { type: 'next' }, b.since + 6000);
    expect(b.stage).toBe('mystery');
    await setDoc(ref, { bar: b, barVotes: [] });
    const rivals = users.filter((_, k) => k % 6 !== b.mystery!.team);
    await Promise.all(rivals.map((u) => submitVote(u.ref, b, s, u.id, 0, b.since + 500)));
    readVotes(b, s, (await getDocFromServer(ref)).data()!.barVotes);
    expect(allVoted(b, s)).toBe(true);
    play(b, s, users, users[0].id, true, { type: 'tick' }, b.since + 1000);
    expect(b.stage).toBe('unmask');
    play(b, s, users, users[0].id, true, { type: 'next' }, b.since + 6000);
    expect(b.stage).toBe('race');
    await setDoc(ref, { bar: b, barVotes: [] });
    await Promise.all(users.map((u, k) => submitVote(u.ref, b, s, u.id, 200 + k, b.since + 5000)));
    const times = (await getDocFromServer(ref)).data()!.barVotes;
    expect(times).toHaveLength(30);
    readVotes(b, s, [...data.barVotes, ...times]);
    for (const [k, u] of users.entries()) expect(b.teams[k % 6].times![u.id]).toBe(200 + k);
    play(b, s, users, users[0].id, true, { type: 'tick' }, b.since + 6000);
    expect(b.stage).toBe('result');
    expect(b.teams.map((t) => t.gain)).toEqual([3, 1, 1, 1, 1, 1]);
    await deleteDoc(ref);
  } finally {
    await Promise.all(apps.map((app) => deleteApp(app)));
  }
});
