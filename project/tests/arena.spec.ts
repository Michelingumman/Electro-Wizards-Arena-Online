import { test, expect, Page, Browser } from '@playwright/test';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore, updateDoc } from 'firebase/firestore';
import { CARD_POOL, CAN_CUP_CARD_POOL } from '../src/config/cards';
import type { Party } from '../src/types/game';

// Seed specific card combinations after starting a real match via the lobby.
const app = initializeApp({ projectId: 'demo-electro-arena', apiKey: 'demo-key' });
const auth = getAuth(app);
const db = getFirestore(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
connectFirestoreEmulator(db, '127.0.0.1', 8080);
test.beforeAll(async () => { await signInAnonymously(auth); });

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const open = async (page: Page, path: string, name: string) => {
  await page.goto(path);
  await expect(page.getByText('LOKAL TESTARENA')).toBeVisible();
  await page.getByLabel('Ditt smeknamn').fill(name);
};
async function room(host: Page, browser: Browser, mode: string) {
  await open(host, '/', 'Mira');
  await button(host, new RegExp(mode)).click();
  await button(host, 'Skapa spelrum').click();
  const code = await host.getByTestId('room-code').innerText();
  const guest = await browser.newPage({ viewport: { width: 360, height: 680 } });
  await open(guest, '/?kod=' + code, 'Noel');
  await button(guest, 'Gå med i rummet').click();
  await expect(host.getByText('Noel')).toBeVisible();
  const ref = doc(db, 'parties', 'room-' + code);
  const state = async () => (await getDoc(ref)).data() as Party;
  async function start(...cardIds: string[]) {
    await button(host, 'Starta match').click();
    await expect(host.getByRole('status')).toBeVisible();
    const party = await state();
    for (const [i, id] of cardIds.entries()) {
      const card = [...CARD_POOL, ...CAN_CUP_CARD_POOL].find(c => c.id === id);
      if (!card) throw new Error('Missing fixture ' + id);
      party.players[i].cards = [card];
    }
    await updateDoc(ref, { currentTurn: party.players[0].id, players: party.players });
    await expect(host.getByRole('status')).toHaveText('Din tur');
  }
  return { guest, code, ref, start, state };
}

test('Classic – one round, score, duplicate name, reconnect and rematch', async ({ page, browser }) => {
  const { guest, code, start, state } = await room(page, browser, 'Classic Duel');
  const extra = await browser.newPage();
  await open(extra, '/?kod=' + code, ' mira ');
  await button(extra, 'Gå med i rummet').click();
  await expect(extra.getByRole('alert')).toContainText('upptaget');
  await extra.close();
  await page.getByText('Regler', { exact: true }).click();
  await expect(page.getByText(/Max 4 per drag/)).toBeVisible();
  await page.getByText('Regler', { exact: true }).click();
  await button(page, 'Inställningar').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Inställningar')).toBeFocused();
  await button(page, 'Inställningar').click();
  await page.getByLabel('Antal rundor').fill('1');
  await button(page, 'Spara inställningar').click();
  await expect(guest.getByText(/1 rund/)).toBeVisible();
  await start('fireball', 'ice-chard');
  await button(page, 'Regler').click();
  await expect(page.getByRole('dialog')).toContainText('Max 4 per drag');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Regler')).toBeFocused();
  await guest.reload();
  await expect(guest.getByRole('status')).toHaveText('Mira spelar');
  await button(page, /Stugkastet/).click();
  await button(page, /Noel/).click();
  await expect(guest.getByRole('status')).toHaveText('Din tur');
  await button(guest, /Isig stavstöt/).click();
  await button(guest, /Mira/).click();
  await expect(page.getByText('Mira vann!')).toBeVisible();
  expect((await state()).players.map(p => p.score)).toEqual([4, 2]);
  await button(page, 'Revansch').click();
  await expect(guest.getByRole('status')).toBeVisible();
  expect((await state()).turnsPlayed).toBe(0);
  await page.screenshot({ path: 'test-results/classic.png', animations: 'disabled' });
  await guest.close();
});

test('Afterski – ending on time card, custom limit', async ({ page, browser }) => {
  const { guest, start } = await room(page, browser, 'Afterski');
  await button(page, 'Inställningar').click();
  await page.getByLabel('Tidsgräns i minuter').fill('1');
  await button(page, 'Spara inställningar').click();
  await expect(guest.getByText(/når 1 minut/)).toBeVisible();
  await start('clockwork-chug');
  await button(page, /Tidstjuven/).click();
  await button(page, 'Välj mål').click();
  await button(page, /Noel/).click();
  await expect(guest.getByText('Mira vann!')).toBeVisible();
  await button(page, 'Revansch').click();
  await expect(guest.getByRole('status')).toBeVisible();
  await expect(guest.getByRole('region', { name: 'Din hand' }).getByRole('button')).toHaveCount(4);
  await expect(guest.locator('.hand-card').first()).toHaveCSS('opacity', '1');
  await guest.screenshot({ path: 'test-results/afterski.png', animations: 'disabled' });
  await guest.close();
});

test('Can Cup – custom capacity, confirmed hit and loss', async ({ page, browser }) => {
  const { guest, start, state } = await room(page, browser, 'Can Cup');
  await button(page, 'Inställningar').click();
  await page.getByLabel('Klunkar per burk').fill('1');
  await page.getByLabel('Tomma burkar för förlust').fill('1');
  await button(page, 'Spara inställningar').click();
  await expect(guest.getByText(/har 1 klunk/)).toBeVisible();
  await start('cc-take-a-sip');
  expect((await state()).players[1].canCup?.sipsLeft).toBe(1);
  await button(page, /Ta en Klunk/).click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Ta en Klunk');
  await page.screenshot({path: 'test-results/card.png', animations: 'disabled'});
  await button(page, 'Välj mål').click();
  await button(page, /Noel/).click();
  await button(guest, /Bekräfta/).click();
  await expect(guest.getByText('Du förlorade!')).toBeVisible();
  await expect(guest.getByText('1 tom burk')).toHaveCSS('opacity', '1');
  await expect(page.getByText(/Noel förlorade/)).toBeVisible();
  await guest.close();
});

test('Can Cup – ten connected players, relay to another target, host handover', async ({ page, browser }) => {
  const { guest, start, code, state } = await room(page, browser, 'Can Cup');
  const others: Page[] = [];
  for (let n = 3; n <= 10; n++) {
    const other = await browser.newPage();
    others.push(other);
    await open(other, '/?kod=' + code, 'Gäst ' + n);
    await button(other, 'Gå med i rummet').click();
    await expect(page.getByText('Gäst ' + n, { exact: true })).toBeVisible();
  }
  await expect(page.getByText('Gäst 10', { exact: true })).toBeInViewport();
  await page.screenshot({ path: 'test-results/lobby.png', fullPage: true, animations: 'disabled' });
  await start('cc-pass-it-on');
  await expect(guest.locator('.hand-card').first()).toHaveCSS('opacity', '1');
  await guest.screenshot({ path: 'test-results/group.png', animations: 'disabled' });
  await button(page, /Passa Vidare/).click();
  await button(page, 'Välj mål').click();
  await button(page, /Noel/).click();
  await expect(guest.getByRole('status')).toContainText('passar till');
  await button(guest, /Gäst 10/).click();
  await button(guest, /Bekräfta/).click();
  await expect(button(others[7], /Bekräfta/)).toBeVisible();
  await expect(guest.getByRole('status')).toHaveText('Din tur');
  await button(page, 'Lämna rummet').click();
  await button(page, 'Spela vidare').click();
  await button(page, 'Lämna rummet').click();
  await button(page, 'Lämna matchen').click();
  await expect(page.getByLabel('Ditt smeknamn')).toBeVisible();
  const party = await state();
  expect(party.players).toHaveLength(9);
  expect(party.leaderId).toBe(party.players[0].id);
  await Promise.all([guest, ...others].map(p => p.close()));
});

test('Can Cup – locked hand passes once, temporary protection expires', async ({ page, browser }) => {
  const { guest, start, state } = await room(page, browser, 'Can Cup');
  await start('cc-bathroom-break', 'cc-take-a-sip');
  await button(page, /Toapaus/).click();
  await button(page, 'Spela kort').click();
  await button(guest, /Byt hand och passa/).click();
  await expect(page.getByRole('status')).toHaveText('Din tur');
  const party = await state();
  expect(party.players[0].effects).toBeUndefined();
  expect(party.players[1].cards).toHaveLength(4);
  await guest.close();
});

test('Can Cup – memory duel, reload and settle the losing player', async ({ page, browser }) => {
  const { guest, start, state } = await room(page, browser, 'Can Cup');
  await start('cc-memory');
  await button(page, /Bordsminne/).click();
  await button(page, 'Utmana').click();
  await page.getByRole('combobox').selectOption({ label: 'Noel' });
  await button(page, 'Starta utmaning').click();
  await expect(guest.getByText('Utmaning pågår')).toBeVisible();
  await expect(page.locator('.challenge-panel')).toHaveCSS('opacity', '1');
  await page.screenshot({path: 'test-results/challenge.png', animations: 'disabled'});
  await page.reload();
  await button(page, /Tryck för att avgöra/).click();
  await page.getByLabel('Vinnare').selectOption({ label: 'Mira' });
  await button(page, 'Bekräfta resultat').click();
  await expect(guest.locator('.seat').first()).toBeVisible();
  await guest.screenshot({ path: 'test-results/cup.png', animations: 'disabled' });
  await button(guest, /Bekräfta · 3/).click();
  await expect(button(guest, /Bekräfta/)).toHaveCount(0);
  expect((await state()).players[1].canCup?.sipsLeft).toBe(7);
  await guest.close();
});

test('Can Cup – synchronized reaction duel and single penalty', async ({ page, browser }) => {
  const { guest, start, state } = await room(page, browser, 'Can Cup');
  await start('cc-hur-full-e-du');
  await button(page, /HUR FULL/).click();
  await button(page, 'Utmana').click();
  await page.getByRole('combobox').selectOption({ label: 'Noel' });
  await button(page, 'Starta utmaning').click();
  await Promise.all([page, guest].map(p => button(p, 'Acceptera duell').click()));
  await button(page, 'TRYCK NU').click();
  await expect(button(page, 'Tid registrerad')).toBeVisible();
  await button(guest, 'TRYCK NU').click();
  await button(page, 'Fortsätt').click();
  await expect(guest.getByRole('status')).toHaveText('Din tur');
  const party = await state();
  expect(Object.values(party.pendingCanCupSips ?? {}).reduce((sum, item) => sum + item.totalSips, 0)).toBe(6);
  await guest.close();
});

test('Afterski – three players on a small screen and desktop, rim duel', async ({ page, browser }) => {
  const { guest, start, code } = await room(page, browser, 'Afterski');
  const third = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await open(third, '/?kod=' + code, 'Rio');
  await third.screenshot({ path: 'test-results/desktop.png', animations: 'disabled' });
  await button(third, 'Gå med i rummet').click();
  await expect(page.getByText('Rio')).toBeVisible();
  await start('rhyme-relay');
  await expect(third.locator('.hand-card').first()).toHaveCSS('opacity', '1');
  await expect(third.locator('.seat').last().locator('..')).toHaveCSS('opacity', '1');
  await third.screenshot({ path: 'test-results/table.png' });
  await button(page, /Rimstafett/).click();
  await button(page, 'Utmana').click();
  await page.getByRole('combobox').first().selectOption({ label: 'Noel' });
  await page.getByRole('combobox').last().selectOption({ label: 'Rio' });
  await button(page, 'Starta utmaning').click();
  await button(page, /Tryck för att avgöra/).click();
  await page.getByLabel('Vinnare').selectOption({ label: 'Noel' });
  await button(page, 'Bekräfta resultat').click();
  await expect(guest.getByRole('status')).toHaveText('Din tur');
  await expect(guest.getByText(/12 mana ·/).first()).toBeVisible();
  await third.close();
  await guest.close();
});
