import { test, expect, Page, Browser } from '@playwright/test';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore, runTransaction, updateDoc } from 'firebase/firestore';
import { partyCodes } from '../src/utils/party';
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
  if (mode === 'Bar mot bar') await button(host, 'Jag tar risken').click();
  const code = await host.getByTestId('room-code').innerText();
  expect(code).toMatch(/^\d{2}$/);
  const guest = await browser.newPage({ viewport: { width: 360, height: 680 } });
  await open(guest, '/?kod=' + code, 'Noel');
  await button(guest, 'Gå med i rummet').click();
  if (mode === 'Bar mot bar') await button(guest, 'Jag tar risken').click();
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

test('A shared game URL opens the right lobby on a new phone and survives reload', async ({ page, browser }) => {
  await open(page, '/', 'Kim');
  await button(page, /Can Cup/).click();
  await button(page, 'Skapa spelrum').click();
  const code = await page.getByTestId('room-code').innerText();
  const guest = await browser.newPage({ viewport: { width: 360, height: 680 } });
  const gameUrl = page.url();
  const token = new URL(gameUrl).searchParams.get('r');
  expect(token).toBeTruthy();
  await open(guest, gameUrl, 'Nina');
  await expect(guest.getByLabel('Rumskod')).toHaveValue(code);
  expect(new URL(guest.url()).searchParams.get('r')).toBe(token);
  await button(guest, 'Gå med i rummet').click();
  await expect(page.getByText('Nina')).toBeVisible();
  await guest.reload();
  await expect(guest.getByText('I rummet · 2')).toBeVisible();
  await button(guest, 'Inställningar').click();
  await button(guest, 'Lämna rummet').click();
  await expect(page.getByText('I rummet · 1')).toBeVisible();
  await open(guest, '/?kod=' + code + '&r=old-room', 'Nina');
  await button(guest, 'Gå med i rummet').click();
  await expect(guest.getByRole('alert')).toContainText('gått ut');
  await expect(page.getByText('I rummet · 1')).toBeVisible();
  await button(page, 'Inställningar').click();
  await button(page, 'Lämna rummet').click();
  await expect(page.getByLabel('Ditt smeknamn')).toBeVisible();
  await open(guest, '/?kod=' + code, 'Nina');
  await button(guest, 'Gå med i rummet').click();
  await expect(guest.getByRole('alert')).toContainText('Hittar inte rum ' + code);
  await guest.close();
});

test('Two hosts competing for one expired code never overwrite the winning room', async ({ page, browser }) => {
  const codes = partyCodes();
  expect(new Set(codes).size).toBe(100);
  const refs = codes.map(code => doc(db, 'parties', 'room-' + code));
  const other = await browser.newPage();
  await Promise.all([open(page, '/', 'Liv'), open(other, '/', 'Eli')]);
  // Only reserve unused slots in the local emulator. Keep existing test rooms intact.
  const reserved = await runTransaction(db, async tx => {
    const docs = await Promise.all(refs.map(ref => tx.get(ref)));
    const empty = docs.filter(d => !d.exists());
    const last = empty.find(d => d.id.startsWith('room-0')) ?? empty[0];
    for (const d of empty) {
      tx.set(d.ref, { code: d.id.slice(5), expiresAt: d === last ? 1 : Date.now() + 120000, fixture: auth.currentUser!.uid });
    }
    return { last: last.id.slice(5), refs: empty.map(d => d.ref) };
  });
  try {
    await Promise.all([page, other].map(p => button(p, 'Skapa spelrum').click()));
    const outcomes = await Promise.all([page, other].map(p =>
      p.getByTestId('room-code').or(p.getByRole('alert')).innerText({ timeout: 25000 })));
    expect(outcomes).toContain(reserved.last);
    expect(outcomes).toContain('Alla rumskoder är upptagna. Försök igen om en stund.');
    const winner = outcomes.indexOf(reserved.last);
    const host = [page, other][winner];
    const guest = [page, other][1 - winner];
    await expect(host.getByText(winner === 0 ? 'Liv (du)' : 'Eli (du)')).toBeVisible();
    await button(guest, /^Gå med$/).click();
    await guest.getByLabel('Rumskod').fill(reserved.last);
    await button(guest, 'Gå med i rummet').click();
    await expect(host.getByText('I rummet · 2')).toBeVisible();
    await button(guest, 'Inställningar').click();
    await button(guest, 'Lämna rummet').click();
    await expect(host.getByText('I rummet · 1')).toBeVisible();
    await button(host, 'Inställningar').click();
    await button(host, 'Lämna rummet').click();
    await expect(host.getByLabel('Ditt smeknamn')).toBeVisible();
  } finally {
    await other.close();
    await runTransaction(db, async tx => {
      const docs = await Promise.all(reserved.refs.map(ref => tx.get(ref)));
      for (const d of docs) if (d.data()?.fixture === auth.currentUser!.uid) tx.delete(d.ref);
    });
  }
});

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
  await expect(page.getByRole('switch', {name:'Ljud'})).toBeVisible();
  await page.screenshot({path:'test-results/settings-classic.png',animations:'disabled'});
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
  await button(page, 'Välj mål').click();
  await button(page, /Noel/).click();
  await expect(guest.getByRole('status')).toHaveText('Din tur');
  await button(guest, /Isig stavstöt/).click();
  await button(guest, 'Välj mål').click();
  await button(guest, /Mira/).click();
  await expect(page.getByText('Mira vann!')).toBeVisible();
  expect((await state()).players.map(p => p.score)).toEqual([4, 2]);
  await button(page, 'Revansch').click();
  await expect(guest.getByRole('status')).toBeVisible();
  expect((await state()).turnsPlayed).toBe(0);
  await page.screenshot({ path: 'test-results/classic.png', animations: 'disabled' });
  await guest.close();
});

test('Afterski – six players see the actual roulette targets, capped refill and tie-break', async ({ page, browser }) => {
  const { guest, code, start, ref, state } = await room(page, browser, 'Afterski');
  const extra: Page[] = [];
  for (const name of ['Lo','Ali','Mio','Bea']) {
    const p = await browser.newPage({ viewport: { width: 320, height: 640 } });
    extra.push(p);
    await open(p, '/?kod=' + code, name);
    await button(p, 'Gå med i rummet').click();
    await expect(page.getByText(name, { exact: true })).toBeVisible();
  }
  await start('shotgun');
  await expect(extra[0].locator('.hand-card')).toHaveCount(4);
  await expect.poll(() => extra[0].locator('.hand-card').evaluateAll(cards =>
    cards.every(c => c.getBoundingClientRect().bottom <= innerHeight))).toBe(true);
  await button(page, /Afterski-roulette/).click();
  await button(page, 'Välj mål').click();
  await button(page, /Noel/).click();
  await expect(guest.getByRole('status')).toHaveText('Din tur');
  const after = await state();
  const affected = after.lastAction!.affectedPlayerIds!;
  expect(new Set(affected).size).toBe(2);
  const random = after.players.find(p => p.id === affected[1])!;
  await expect(button(guest, 'Senaste draget')).toContainText('Noel och ' + random.name);
  after.players[1].mana = 14;
  await updateDoc(ref, { players: after.players });
  await button(guest, /\+6 mana.*\+10 berusning/).click();
  await expect(button(guest, 'Full mana')).toBeDisabled();
  const { players } = await state();
  players.forEach((p, i) => { p.manaIntake = i + 1; p.drunkSeconds = i === 5 ? 600 : 0; });
  await updateDoc(ref, { players, status: 'finished', winner: players[0].id });
  await expect(guest.getByText('Lägst berusning avgjorde')).toBeVisible();
  await guest.screenshot({path:'test-results/afterski-tie.png',fullPage:true,animations:'disabled'});
  await Promise.all([guest, ...extra].map(p => p.close()));
});

test('Bar – a code reused during the welcome cannot seat a guest in the wrong room', async ({ page, browser }) => {
  await open(page, '/?spel=bar', 'Ada');
  await button(page, 'Skapa spelrum').click();
  await button(page, 'Jag tar risken').click();
  const code = await page.getByTestId('room-code').innerText();
  const ref = doc(db, 'parties', 'room-' + code);
  const guest = await browser.newPage();
  await open(guest, '/?kod=' + code, 'Lou');
  await button(guest, 'Gå med i rummet').click();
  await expect(button(guest, 'Jag tar risken')).toBeVisible();
  await expect(page.getByText('1 av 30 inne')).toBeVisible();
  await updateDoc(ref, { inviteId: 'another-party' });
  await button(guest, 'Jag tar risken').click();
  await expect(guest.getByRole('alert')).toContainText('gått ut');
  expect((await getDoc(ref)).data()?.players).toHaveLength(1);
  await guest.close();
});

test('Bar – six small phones, boost and sabotage, the deciding point is explained', async ({page, browser}) => {
  const { guest, code, ref, state } = await room(page, browser, 'Bar mot bar');
  const phones = [page, guest];
  for (const name of ['Lo','Ali','Mio','Bea']) {
    const p = await browser.newPage({ viewport: { width: 320, height: 640 } });
    phones.push(p);
    await open(p, '/?kod=' + code, name);
    await button(p, 'Gå med i rummet').click();
    await button(p, 'Jag tar risken').click();
    await expect(p.getByTestId('room-code')).toHaveText(code);
  }
  await expect(page.getByText('6 av 30 inne')).toBeVisible();
  await button(page, 'Starta match').click();
  await Promise.all(phones.map(p => button(p, /^Passa$/).click()));
  await expect(button(page, 'Vi är redo')).toBeVisible();
  const bar = (await state()).bar!;
  bar.hand = ['short','safe','ice'];
  for (const team of bar.teams) team.question = {
    text: 'Vilken artist eller grupp förknippas med ”Shape of You”?',
    options: ['Loreen','Ed Sheeran','Coldplay','Black Eyed Peas'], correct: [1],
  };
  await updateDoc(ref, { bar });
  await button(page, /^Husets garanti$/).click();
  await button(page, 'Spela Husets garanti').click();
  await button(guest, /^Snabbkassa$/).click();
  await button(guest, 'Spela Snabbkassa').click();
  await button(page, 'Spara försvaret').click();
  const small = phones[2];
  await expect(small.getByRole('status')).toBeInViewport({ratio:1});
  await expect(small.locator('.bar-answers button').last()).toBeInViewport({ratio:1});
  await small.screenshot({path:'test-results/bar-small-six.png',animations:'disabled'});
  await Promise.all(phones.map((p, i) => p.locator('.bar-answers button').nth(i % 2).click()));
  await button(page, 'Lås lagets svar').click();
  await button(guest, 'Lås lagets svar').click();
  await expect(small.getByText('Husets garanti +1 klunk', {exact:true})).toBeVisible();
  await small.screenshot({path:'test-results/bar-point.png',animations:'disabled'});
  await Promise.all(phones.slice(1).map(p=>p.close()));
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

test('Can Cup – shielded hit after refresh spends water once and preserves the can', async ({ page, browser }) => {
  const { guest, start, ref, state } = await room(page, browser, 'Can Cup');
  await start('cc-water-break', 'cc-take-a-sip');
  await button(page, /Vattenpaus/).click();
  await button(page, 'Spela kort').click();
  await expect(guest.getByRole('status')).toHaveText('Din tur');
  // Keep the new hand playable even if the random replacement requires a partly empty can.
  const afterWater = await state();
  afterWater.players[0].cards = [CAN_CUP_CARD_POOL.find(c=>c.id === 'cc-take-a-sip')!];
  await updateDoc(ref, {players:afterWater.players});
  await page.reload();
  await expect(page.getByText(/10 kvar · 2 vatten/)).toBeVisible();
  await button(guest, /Ta en Klunk/).click();
  await button(guest, 'Välj mål').click();
  await button(guest, /Mira/).click();
  await expect(page.getByRole('status')).toHaveText('Bekräfta först');
  await expect(page.getByText('Välj ett kort')).toHaveCount(0);
  await expect(button(page,'Senaste draget')).toHaveCount(1);
  await expect(button(page,'Senaste draget')).toContainText('Noel träffade Mira');
  await expect(page.locator('.pixel-trail')).toHaveCount(1);
  await page.screenshot({path:'test-results/hit.png',animations:'disabled'});
  await button(page, /^Bekräfta · −1 vatten$/).click();
  await expect(page.getByRole('status')).toHaveText('Din tur');
  await expect(page.getByText('Välj ett kort')).toBeVisible();
  await expect(page.getByText(/10 kvar · 1 vatten/)).toBeVisible();
  const mira = button(guest, /Mira 10.10 0 tomma/);
  await expect(mira).toHaveAccessibleName(/Vatten 1|1 vatten/);
  expect((await state()).players[0].canCup).toMatchObject({ waterSips: 1, sipsLeft: 10 });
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
  await expect(guest.getByText('Ute', { exact: true })).toBeVisible();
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
  await button(page, 'Inställningar').click();
  await button(page, 'Lämna rummet').click();
  await button(page, 'Spela vidare').click();
  await button(page, 'Inställningar').click();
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
  await expect(button(guest, /Byt hand och passa/)).toBeVisible();
  await expect(guest.getByText('Välj ett kort')).toHaveCount(0);
  await button(guest, /Byt hand och passa/).click();
  await expect(page.getByRole('status')).toHaveText('Bekräfta först');
  await button(page, /^Bekräfta · 1 klunk$/).click();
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
  await expect(guest.locator('[data-seat-id]')).toHaveCount(2);
  await expect(guest.locator('.glass')).toHaveCount(2);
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
  await expect(guest.getByText('Utmaning pågår')).toHaveCount(0);
  const party = await state();
  expect(party.currentTurn).toBe(party.players[1].id);
  expect(Object.values(party.pendingCanCupSips ?? {}).reduce((sum, item) => sum + item.totalSips, 0)).toBe(6);
  if (party.pendingCanCupSips?.[party.currentTurn]) {
    await expect(guest.getByRole('status')).toHaveText('Bekräfta först');
    await button(guest, /Bekräfta · 4 klunkar/).click();
  }
  await expect(guest.getByRole('status')).toHaveText('Din tur');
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

test('Fan – switch cards with one tap, dismiss outside and with Escape without playing', async ({page,browser}) => {
  const { guest, state, ref } = await room(page, browser, 'Can Cup');
  await button(page,'Starta match').click();
  await expect(page.getByRole('status')).toBeVisible();
  const players = (await state()).players;
  await updateDoc(ref, { currentTurn: players[0].id });
  await expect(page.getByRole('status')).toHaveText('Din tur');
  const cards = page.getByRole('region',{name:'Din hand'}).getByRole('button');
  const peek = page.getByRole('dialog');
  for(const width of [390,320]) {
    await page.setViewportSize({width,height:width===320 ? 620 : 844});
    await expect(cards).toHaveCount(4);
    await page.screenshot({path:'test-results/hand-'+width+'.png',animations:'disabled'});
    for(const i of [0,1,3,2]) {
      await cards.nth(i).click({timeout:3500});
      await expect(peek).toHaveAccessibleName(players[0].cards[i].name);
      await expect(cards.nth(i)).toHaveAttribute('aria-pressed','true');
    }
    await expect(peek).toHaveCSS('opacity','1');
    await page.screenshot({path:'test-results/peek-'+width+'.png',animations:'disabled'});
    await page.getByRole('heading',{name:'Can Cup'}).click();
    await expect(peek).toHaveCount(0);
    await cards.nth(1).click();
    await page.keyboard.press('Escape');
    await expect(peek).toHaveCount(0);
  }
  expect((await state()).turnsPlayed).toBe(0);
  await guest.close();
});
