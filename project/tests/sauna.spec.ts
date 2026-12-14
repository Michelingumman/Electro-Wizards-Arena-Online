import { test, expect, type Page, devices, webkit } from '@playwright/test';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  collection,
  query,
  getDocs,
  where,
  documentId,
} from 'firebase/firestore';
import { missions, move, newNight, heat, points } from '../src/sauna/game';

const app = initializeApp({ projectId: 'demo-electro-arena', apiKey: 'demo-test' }, 'hut-tests');
const db = getFirestore(app);
connectFirestoreEmulator(db, '127.0.0.1', 8080);
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function shot(p: Page, name: string) {
  await p.locator('.hut h1, .hut h2').first().waitFor();
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: 'test-results/hut-' + name + '.png', fullPage: true, animations: 'disabled' });
  expect(await p.evaluate(() => document.body.scrollWidth <= window.innerWidth)).toBe(true);
}

test('Bastuligan – distinct assignments, swaps, one guess, one heart and host authority', () => {
  const n = newNight('p0', 'A');
  expect(() => move(n, 'p0', { type: 'start' })).toThrow();
  for (let i = 1; i < 12; i++) move(n, 'p' + i, { type: 'join', name: 'P' + i });
  expect(() => move(n, 'p12', { type: 'join', name: 'Extra' })).toThrow();
  expect(() => move(n, 'p1', { type: 'start' })).toThrow();
  move(n, 'p0', { type: 'start' });
  expect(new Set(n.players.flatMap((p) => p.cards)).size).toBe(36);
  expect(missions.length).toBeGreaterThan(36);
  expect(new Set(n.toasts).size).toBe(3);
  const old = n.players[0].cards[0];
  move(n, 'p0', { type: 'change', card: old });
  const first = n.players[0].cards[0];
  expect(first).not.toBe(old);
  expect(new Set(n.players.flatMap((p) => p.cards)).size).toBe(36);
  expect(() => move(n, 'p0', { type: 'change', card: first })).toThrow();
  for (const p of n.players) {
    p.cards
      .slice(0, 2)
      .forEach((card, i) => move(n, p.id, { type: 'post', id: p.id + '-' + i, card, clue: 'Spår' }));
  }
  expect(heat(n)).toBe(100);
  expect(() => move(n, 'p0', { type: 'post', id: 'again', card: first, clue: 'Oops' })).toThrow();
  expect(() => move(n, 'p0', { type: 'guess', id: 'p0-0', choice: first })).toThrow();
  move(n, 'p1', { type: 'guess', id: 'p0-0', choice: first });
  expect(() => move(n, 'p1', { type: 'guess', id: 'p0-0', choice: first })).toThrow();
  move(n, 'p1', { type: 'star', id: 'p0-1' });
  move(n, 'p1', { type: 'star', id: 'p0-0' });
  expect(points(n, 'p0').hearts).toBe(1);
  expect(points(n, 'p1').total).toBe(5);
  expect(() => move(n, 'p1', { type: 'finish' })).toThrow();
  move(n, 'p0', { type: 'finish' });
  expect(() => move(n, 'p1', { type: 'star', id: 'p0-1' })).toThrow();
  expect(() => move(n, 'p1', { type: 'remove', id: 'p0-0' })).toThrow();
  move(n, 'p0', { type: 'remove', id: 'p0-0' });
  expect(n.stars).toEqual({});
  expect(points(n, 'p1').total).toBe(4);
});

test('Bastuligan – solo, small screens and local album', async ({ page }) => {
  await page.goto('/bastuligan');
  await shot(page, 'home');
  await btn(page, 'Provspela själv').click();
  await expect(page.getByText('Dina uppdrag')).toBeVisible();
  await shot(page, 'cards');
  await page.setViewportSize({ width: 320, height: 640 });
  await shot(page, 'small');
  await btn(page, 'Gemensamma skålar').click();
  await expect(page.locator('.hut-ritual p')).toHaveCount(1);
  await btn(page, 'Tillbaka').click();
  await btn(page, 'Dölj').click();
  await expect(page.getByText('Håll masken…')).toBeVisible();
  await btn(page, 'Visa').click();
  await btn(page, 'Lämna ett spår').click();
  await page.getByLabel('Kort ledtråd').fill('Ingen såg mig');
  await btn(page, 'Lägg i albumet').click();
  await expect(page.getByText(/Ingen såg mig/)).toBeVisible();
  await btn(page, 'Ligan').click();
  await btn(page, 'Dags för final').click();
  await btn(page, 'Avslöja ligan').click();
  await expect(page.getByText('Kvällens bastuboss')).toBeVisible();
  await btn(page, 'Inställningar').click();
  await btn(page, 'Avsluta provspel').click();
  await expect(btn(page, 'Provspela själv')).toBeVisible();
});

test('Bastuligan – three phones with encrypted photo, refresh, vote, deletion and finale', async ({
  page,
  browser,
}) => {
  test.setTimeout(100000);
  const safari = await webkit.launch({ channel: undefined });
  const writer = await safari.newPage({ ...devices['iPhone 13'] });
  const guest = await browser.newPage({ ...devices['Pixel 5'], deviceScaleFactor: 1 });
  try {
    await page.goto('/bastuligan');
    await page.getByLabel('Ditt smeknamn').fill('Ada');
    await btn(page, 'Skapa kväll').click();
    await expect(page.getByText('Samla ligan')).toBeVisible();
    const url = page.url();
    const id = new URL(url).hash.slice(1).split('.')[0];
    const roomRef = doc(db, 'parties', 'bastu-' + id);
    const prefix = 'bastu-' + id + '-picture-';
    const pictures = query(
      collection(db, 'parties'),
      where(documentId(), '>=', prefix),
      where(documentId(), '<', prefix + '~'),
    );
    const data = (await getDocFromServer(roomRef)).data()!;
    expect(Object.keys(data).sort()).toEqual(['box', 'iv']);
    await guest.goto(url.slice(0, -1) + (url.endsWith('0') ? '1' : '0'));
    await expect(guest.getByText(/Kunde inte öppna kvällen/)).toBeVisible();
    for (const [p, name] of [
      [writer, 'Finn'],
      [guest, 'Elsa'],
    ] as const) {
      await p.goto(url);
      await p.getByLabel('Ditt smeknamn').fill(name);
      await btn(p, 'Gå in i stugan').click();
      await expect(p.getByText('Samla ligan')).toBeVisible();
    }
    await shot(page, 'lobby');
    await btn(page, 'Tänd bastun').click();
    await expect(writer.getByText('Dina uppdrag')).toBeVisible();
    await writer.getByRole('button', { name: /Hytta/ }).tap();
    const scene = await writer.locator('.fjord').evaluate((c) => (c as HTMLCanvasElement).toDataURL());
    const image = Buffer.from(scene.split(',')[1], 'base64');
    await btn(writer, 'Lämna ett spår').tap();
    await writer
      .locator('input[type=file]')
      .setInputFiles({ name: 'fixture.png', mimeType: 'image/png', buffer: image });
    await expect(writer.getByAltText('Förhandsvisning')).toBeVisible();
    await writer.getByLabel('Kort ledtråd').fill('Norsk standard, svensk hyra');
    await btn(writer, 'Lägg i albumet').tap();
    await expect(writer.getByText(/Norsk standard, svensk hyra/)).toBeVisible();
    const uploaded = (await getDocs(pictures)).docs;
    expect(uploaded).toHaveLength(1);
    expect(Object.keys(uploaded[0].data()).sort()).toEqual(['box', 'iv']);
    await page.reload();
    await page.getByRole('button', { name: /Album/ }).click();
    await expect(page.getByAltText('Fotospår')).toBeVisible();
    await expect(page.locator('.hut-option')).toHaveCount(3);
    await shot(page, 'album');
    await page.locator('.hut-option').first().click();
    await expect(page.getByText('Din gissning')).toBeVisible();
    await btn(page, 'Min favorit').click();
    await expect(btn(page, 'Min favorit')).toHaveAttribute('aria-pressed', 'true');
    await btn(page, 'Ligan').click();
    await btn(page, 'Dags för final').click();
    await btn(page, 'Avslöja ligan').click();
    await expect(guest.getByText('Kvällens bastuboss')).toBeVisible();
    await expect(page.getByText(/Guldsleven · Finn/)).toBeVisible();
    await shot(page, 'final');
    await btn(writer, 'Album').tap();
    await btn(writer, 'Radera spår').tap();
    await writer.getByRole('dialog').getByRole('button', { name: 'Radera spår' }).tap();
    await expect(writer.getByAltText('Fotospår')).toHaveCount(0);
    expect((await getDocs(pictures)).empty).toBe(true);
    await expect(guest.getByText('Alla spår har raderats')).toBeVisible();
    await btn(page, 'Inställningar').click();
    await btn(page, 'Radera kvällen').click();
    await btn(guest, 'Inställningar').click();
    await btn(page, 'Radera allt').click();
    await expect(guest.getByRole('dialog')).toHaveCount(0);
    await expect(guest.getByText('Kvällen finns inte längre.')).toBeVisible();
    expect((await getDocFromServer(roomRef)).exists()).toBe(false);
  } finally {
    await safari.close();
    await guest.close();
  }
});
