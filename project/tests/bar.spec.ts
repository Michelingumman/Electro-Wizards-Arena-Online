import { test, expect, type Page } from '@playwright/test';
import { bank } from '../src/bar/bank';
import { who, howMany, challenges } from '../src/bar/social';
import { balance, removeSeat } from '../src/bar/teams';
import { kind, target, source, startBar, play, final, departure, type Act } from '../src/bar/engine';
import { powers, cards } from '../src/bar/cards';

test('Bar bank – unique playable questions, prompts, bans and cards', () => {
  expect(new Set(bank.map((q) => q.text)).size).toBe(504);
  for (const q of bank) {
    expect(new Set([q.right, ...q.wrong]).size).toBe(4);
    expect(q.text).not.toContain('undefined');
    expect(q.level).toBeLessThan(3);
  }
  expect(new Set([...who, ...howMany]).size).toBe(100);
  expect(new Set(challenges.map((t) => t.word)).size).toBe(50);
  for (const t of challenges) expect(new Set(t.words).size).toBeGreaterThanOrEqual(7);
  expect(powers).toHaveLength(20);
});

function match(count = 4, teams = 2) {
  const players = Array.from({ length: count }, (_, i) => ({ id: 'i' + i, name: 'Spelare ' + i }));
  const s = balance(players, teams);
  const b = startBar(s, 100);
  const act = (id: string, a: Act, ms = 0) => play(b, s, players, id, id === 'i0', a, b.since + ms);
  const host = (a: Act, ms = 0) => act('i0', a, ms);
  return { players, s, b, act, host };
}

test('A captain can claim an existing wrong answer as a bluff, but never the correct one', () => {
  const { b, act, host } = match(6);
  host({ type: 'force' });
  host({ type: 'tick' }, 11000);
  host({ type: 'tick' }, 16000);
  host({ type: 'next' });
  const t = b.teams[0];
  const choice = t.menu[0].items[0];
  const { right, wrong } = bank[choice];
  const serve = (custom: string) => act(t.captain, { type: 'serve', choice, custom });
  expect(() => serve(right.toUpperCase())).toThrow('rätt svar');
  serve('  ' + wrong[0].toUpperCase() + '  ');
  const q = b.teams[1].question!;
  expect(q.options[q.bluff!]).toBe(wrong[0]);
  expect(new Set(q.options).size).toBe(4);
  act(b.teams[1].captain, { type: 'serve', choice: b.teams[1].menu[0].items[0] });
  act('i1', { type: 'vote', value: q.bluff! });
  host({ type: 'tick' }, 11000);
  host({ type: 'tick' }, 16000);
  expect(t.gain).toBe(1);
  expect(t.trap).toBe(true);
});

test('A wrong answer with Husets garanti explains its point', () => {
  const { b, host, act } = match(6);
  b.hand = ['shot', 'safe', 'ice'];
  host({ type: 'serve', card: 'safe' });
  act('i1', { type: 'serve' });
  host({ type: 'vote', value: (b.teams[0].question!.correct[0] + 1) % 4 });
  host({ type: 'tick' }, 11000);
  host({ type: 'tick' }, 16000);
  expect(b.teams[0]).toMatchObject({ gain: 1, score: 1, bonus: [{ card: 'safe', points: 1 }] });
  host({ type: 'next' });
  expect(b.teams[0].bonus).toBeUndefined();
});

test('Equal turns, no duplicate facts, 2–6 teams including 30 players, timed fallback', () => {
  for (let n = 2; n <= 6; n++)
    for (let iter = 0; iter < 5; iter++) {
      const { b, host, act, s } = match(n * 5, n);
      for (let k = 0; k < 8; k++) {
        expect(b.stage).toBe('serve');
        expect(new Set(b.used).size).toBe(b.used.length);
        for (let i = 0; i < n; i++) {
          expect(target(b, i)).not.toBe(i);
          expect(source(b, target(b, i))).toBe(i);
          if (k > 0 && n > 2) expect(target(b, i)).not.toBe(target({ ...b, round: k - 1 }, i));
        }
        host({ type: 'force' });
        if (b.stage === 'poll') {
          for (const t of s.teams) for (const id of t.ids) act(id, { type: 'poll', value: 1 });
        }
        for (const [i, t] of b.teams.entries()) {
          for (const id of s.teams[i].ids) {
            if (kind(b) === 'active' && t.captain === id) continue;
            act(id, { type: 'vote', value: t.question!.correct[0] });
          }
        }
        if (b.stage === 'talk') host({ type: 'tick' }, 40000);
        expect(b.stage).toBe('result');
        expect(b.teams.every((t) => t.score === 2 * (k + 1) + (final(b) ? 2 : 0))).toBe(true);
        if (!final(b)) host({ type: 'next' });
      }
      expect(b.log).toHaveLength(8);
      expect(() => host({ type: 'next' })).toThrow();
    }
});
test('Stage and role checks, duplicate voting, departure and tied personal polls', () => {
  const { b, host, act, s, players } = match(6);
  expect(() => act('i2', { type: 'serve' })).toThrow();
  host({ type: 'force' });
  host({ type: 'vote', value: 0 });
  expect(() => host({ type: 'vote', value: 1 })).toThrow();
  expect(() => act('i4', { type: 'lock', value: 0 })).toThrow();
  expect(() => act('i4', { type: 'vote', value: 1 }, 11000)).toThrow();
  removeSeat(s, 'i0');
  departure(b, s, players.slice(1), 'i0', 0, 0, 500);
  expect(b.teams[0].captain).toBe('i2');
  const m = match();
  for (let k = 0; k < 2; k++) {
    m.host({ type: 'force' });
    m.host({ type: 'tick' }, 20000);
    m.host({ type: 'tick' }, 20000);
    m.host({ type: 'next' });
  }
  m.host({ type: 'force' });
  m.host({ type: 'poll', value: 0 });
  expect(() => m.host({ type: 'poll', value: 1 })).toThrow();
  expect(() => m.host({ type: 'force' })).toThrow();
  m.act('i1', { type: 'poll', value: 0 });
  m.act('i2', { type: 'poll', value: 1 });
  m.act('i3', { type: 'poll', value: 0 });
  expect(m.b.teams[1].question!.correct).toEqual([0, 1]);
});
test('All 20 powers are playable, shields cancel and mirrors return attacks', () => {
  for (const power of powers) {
    const { b, host, act } = match();
    const counter = cards[power][1] === 'counter';
    b.hand = ['shot', counter ? 'double' : power, counter ? power : 'ice'];
    host({ type: 'serve', card: counter ? 'shot' : power, solo: 'i3' });
    act('i1', { type: 'serve' });
    if (b.stage === 'react') act('i1', { type: 'counter', use: counter });
    expect(b.stage).toBe('guess');
    if (counter) {
      expect(b.teams[1].attacks).toEqual([]);
      expect(b.teams[0].attacks).toEqual(power === 'mirror' ? ['shot'] : []);
    } else if (cards[power][1] === 'attack') expect(b.teams[1].attacks).toContain(power);
    if (power === 'split') expect(b.teams[0].question!.excluded).toHaveLength(2);
    if (power === 'swap') expect(b.used).toHaveLength(2);
    host({ type: 'tick' }, 40000);
    host({ type: 'tick' }, 40000);
    expect(b.stage).toBe('result');
    expect(b.teams[0].score).toBe(power === 'risk' ? -2 : power === 'tip' ? 1 : 0);
  }
});

test('Two counters only, optional bluff scores once, missing captains can be bypassed', () => {
  const { b, act, host } = match();
  for (let turn = 0; turn < 3; turn++) {
    b.hand = ['shot', 'safe', 'ice'];
    const send = (n: number) => {
      const t = b.teams[n];
      act(t.captain, {
        type: 'serve',
        choice: t.menu[0]?.items[0] ?? t.offers[0],
        card: n === 0 ? 'shot' : undefined,
        custom: n === 0 && turn === 1 ? 'Extra lurig bluff' : undefined,
      });
    };
    send(0);
    send(1);
    if (turn === 2) {
      for (const id of ['i0', 'i1', 'i2', 'i3']) act(id, { type: 'poll', value: 0 });
      expect(b.stage).toBe('guess');
      expect(b.teams[1].attacks).toEqual(['shot']);
      break;
    }
    expect(b.stage).toBe('react');
    act(b.teams[1].captain, { type: 'counter', use: true });
    expect(b.teams[1].shields).toBe(1 - turn);
    const q = b.teams[1].question!;
    if (turn === 1) act('i1', { type: 'vote', value: q.bluff! });
    host({ type: 'tick' }, 11000);
    host({ type: 'tick' }, 17000);
    expect(b.teams[0].gain).toEqual(turn === 1 ? 1 : 0);
    host({ type: 'next' });
  }
});

const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function snap(page: Page, key: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'test-results/bar-' + key + '.png', fullPage: true, animations: 'disabled' });
  expect(await page.evaluate(() => document.body.scrollWidth <= window.innerWidth)).toBeTruthy();
}
test('Bar mot bar – four phones, eight rounds, bluff, polls, blindtest, score receipt and rematch', async ({
  browser,
  page,
}) => {
  test.setTimeout(155000);
  const pages = [
    page,
    ...(await Promise.all(
      [320, 375, 410].map((width) =>
        browser.newPage({ viewport: { width, height: width === 320 ? 640 : 800 } }),
      ),
    )),
  ];
  let code = '';
  for (const [i, p] of pages.entries()) {
    await p.goto(i ? '/?kod=' + code : '/?spel=bar');
    await p.getByLabel('Ditt smeknamn').fill(['Kim', 'Ida', 'Sam', 'Bo'][i]);
    if (!i) await snap(p, 'home');
    await btn(p, i ? 'Gå med i rummet' : 'Skapa spelrum').click();
    await p.getByTestId('room-code').waitFor();
    if (!i) code = await p.getByTestId('room-code').innerText();
  }
  await expect(btn(page, 'Starta match')).toBeEnabled();
  await btn(page, 'Ändra').click();
  await page.getByLabel('Namn', { exact: true }).fill('Puben');
  await btn(page, 'Spara bar').click();
  await expect(pages[1].getByText('Puben', { exact: true })).toBeVisible();
  await snap(pages[1], 'lobby');
  await btn(page, 'Starta match').click();
  for (let k = 0; k < 8; k++) {
    const captains = k % 2 ? pages.slice(2) : pages.slice(0, 2);
    await expect(page.locator('.bar-round')).toContainText(k + 1 + '/8');
    if (k === 0) {
      await snap(page, 'start');
      await page.locator('.bar-hand button[data-kind=attack]').click();
      await expect(page.locator('.bar-hand p')).toBeVisible();
      await page.getByRole('heading', { name: 'Alla får samma fråga' }).click();
      await expect(page.locator('.bar-hand p')).toHaveCount(0);
      await page.locator('.bar-hand button[data-kind=attack]').click();
      if (await page.getByLabel('Välj rival').count())
        await page.getByLabel('Välj rival').selectOption({ index: 1 });
    }
    for (const p of captains) {
      if (k === 0 && p === page) await p.locator('.bar-hand .arena-primary').click();
      else if (k === 0 || k === 7) await btn(p, 'Vi är redo').click();
      else if (k === 3) {
        await btn(p, 'Skriv tre påståenden').click();
        await p.getByLabel('Sanning 1').fill('Vi har en katt');
        await p.getByLabel('Sanning 2').fill('Vi har badat idag');
        await p.getByLabel('Lögn').fill('Vi är på månen');
        await btn(p, 'Skicka frågan').click();
      } else if (k === 4) {
        await p.locator('.bar-list button').first().click();
        await p.locator('.bar-grid button').nth(0).click();
        await p.locator('.bar-grid button').nth(1).click();
        await btn(p, 'Skicka utmaning').click();
      } else {
        await p.locator('.bar-list button').first().click();
        if (k === 1 || k === 5) {
          await p.locator('.bar-list button').first().click();
          await p.getByPlaceholder('Valfritt, ett felaktigt svar').fill('En jättegod bluff');
          if (k === 1) await snap(p, 'draft');
        }
        await btn(p, 'Skicka frågan').click();
      }
    }
    if (k === 0) {
      await expect(btn(pages[1], 'Spela Isvatten')).toBeVisible();
      await snap(pages[1], 'attack');
      await btn(pages[1], 'Spela Isvatten').click();
    }
    if (k === 2 || k === 6)
      await Promise.all(pages.map((p) => p.locator('.bar-grid button').first().click()));
    if (k === 4) {
      await expect(page.locator('.bar-bans span')).toHaveCount(5);
      await snap(page, 'blind');
    }
    const voters = k === 4 ? pages.slice(2) : pages;
    await expect(voters[0].locator('.bar-answers')).toBeVisible();
    if (k === 0) await snap(pages[1], 'vote');
    await Promise.all(voters.map((p) => p.locator('.bar-answers button').first().click()));
    if (k !== 4) {
      if (k === 0) {
        await expect(btn(page, 'Lås lagets svar')).toBeVisible();
        await page.reload();
      }
      await Promise.all(captains.map((p) => btn(p, 'Lås lagets svar').click()));
    }
    if (k < 7) {
      await expect(btn(page, 'Nästa runda')).toBeVisible();
      if (k === 1) await snap(page, 'reveal');
      await btn(page, 'Nästa runda').click();
    }
  }
  await expect(btn(page, 'Spela igen')).toBeVisible();
  await snap(page, 'receipt');
  await btn(page, 'Spela igen').click();
  await expect(btn(page, 'Vi är redo')).toBeVisible();
  await btn(page, 'Lämna rummet').click();
  await btn(page, 'Lämna matchen').click();
  await expect(btn(pages[1], 'Minst två i varje bar')).toBeVisible();
  for (const p of pages.slice(1)) await p.close();
});
