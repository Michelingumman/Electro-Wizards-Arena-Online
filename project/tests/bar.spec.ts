import { test, expect, type Page, webkit, devices } from '@playwright/test';
import { bank } from '../src/bar/bank';
import { who, howMany, challenges, chants } from '../src/bar/social';
import { balance, removeSeat } from '../src/bar/teams';
import { kind, target, source, startBar, play, final, departure, type Act } from '../src/bar/engine';
import { CHANT_MIN, LIMIT, WINDOW_MS } from '../src/bar/race';
import { readVotes } from '../src/bar/ballots';
import { token } from '../src/bar/engine';
import { powers, cards } from '../src/bar/cards';
import { rituals } from '../src/bar/replay';

test('Bar bank – unique playable questions, prompts, bans and cards', () => {
  expect(new Set(bank.map((q) => q.text)).size).toBe(bank.length);
  expect(bank.length).toBeGreaterThanOrEqual(50);
  expect(new Set(bank.map((q) => q.key)).size).toBe(bank.length);
  for (const q of bank) {
    expect(new Set([q.right, ...q.wrong]).size).toBe(4);
    expect(q.text).not.toContain('undefined');
    expect(q.text.length).toBeLessThan(105);
  }
  expect(new Set([...who, ...howMany]).size).toBe(100);
  expect(new Set(challenges.map((t) => t.word)).size).toBe(50);
  expect(new Set(chants).size).toBe(8);
  for (const line of chants) expect(line).toMatch(/^.{1,70} Skål!$/);
  for (const t of challenges) expect(new Set(t.words).size).toBeGreaterThanOrEqual(7);
  expect(powers).toHaveLength(20);
});

function match(count = 4, teams = 2) {
  const players = Array.from({ length: count }, (_, i) => ({ id: 'i' + i, name: 'Spelare ' + i }));
  const s = balance(players, teams);
  const b = startBar(s, 100);
  play(b, s, players, 'i0', true, { type: 'tick' }, b.since + 60000);
  const act = (id: string, a: Act, ms = 0) => play(b, s, players, id, id === 'i0', a, b.since + ms);
  const host = (a: Act, ms = 0) => act('i0', a, ms);
  function advance(to: number) {
    while (b.round < to) {
      if (b.stage === 'serve') host({ type: 'force' });
      if (b.stage === 'poll')
        for (const id of s.teams.flatMap((t) => t.ids)) act(id, { type: 'poll', value: 0 });
      if (b.stage === 'race') host({ type: 'tick' }, WINDOW_MS);
      if (b.stage === 'guess') host({ type: 'tick' }, 40000);
      if (b.stage === 'talk') host({ type: 'tick' }, 50000);
      host({ type: 'next' }, 6000);
    }
  }
  return { players, s, b, act, host, advance };
}

test('A captain can claim an existing wrong answer as a bluff, but never the correct one', () => {
  const { b, act, host, advance } = match(6);
  advance(3);
  const t = b.teams[0];
  const choice = t.menu[0];
  const { right, wrong } = bank[choice];
  const serve = (custom: string) => act(t.captain, { type: 'serve', choice, custom });
  expect(() => serve(right.toUpperCase())).toThrow('rätt svar');
  serve('  ' + wrong[0].toUpperCase() + '  ');
  const q = b.teams[1].question!;
  expect(q.options[q.bluff!]).toBe(wrong[0]);
  expect(new Set(q.options).size).toBe(4);
  act(b.teams[1].captain, { type: 'serve', choice: b.teams[1].menu[0] });
  act('i1', { type: 'vote', value: q.bluff! });
  host({ type: 'tick' }, 26000);
  host({ type: 'tick' }, 31000);
  expect(t.gain).toBe(1);
  expect(t.trap).toBe(true);
});

test('A wrong answer with Husets garanti explains its point', () => {
  const { b, host, act } = match(6);
  b.hand = ['shot', 'safe', 'ice'];
  host({ type: 'serve', card: 'safe' });
  act('i1', { type: 'serve' });
  host({ type: 'vote', value: (b.teams[0].question!.correct[0] + 1) % 4 });
  host({ type: 'tick' }, 26000);
  host({ type: 'tick' }, 31000);
  expect(b.teams[0]).toMatchObject({ gain: 1, score: 1, bonus: [{ card: 'safe', points: 1 }] });
  expect(() => host({ type: 'next' }, 5900)).toThrow();
  host({ type: 'next' }, 6000);
  expect(b.teams[0].bonus).toBeUndefined();
});

test('Equal turns, no duplicate facts, 2–6 teams including 30 players, timed fallback', () => {
  for (let n = 2; n <= 6; n++)
    for (let iter = 0; iter < 5; iter++) {
      const { b, host, act, s } = match(n * 5, n);
      let score = 0;
      for (let k = 0; k < 8; k++) {
        const timed = k === 1 || k === 7;
        expect(b.stage).toBe(timed ? 'race' : 'serve');
        expect(new Set(b.used).size).toBe(b.used.length);
        for (let i = 0; i < n; i++) {
          expect(target(b, i)).not.toBe(i);
          expect(source(b, target(b, i))).toBe(i);
          if (k > 0 && n > 2) expect(target(b, i)).not.toBe(target({ ...b, round: k - 1 }, i));
        }
        if (timed) {
          for (const t of s.teams) for (const id of t.ids) act(id, { type: 'time', value: 300 }, 3200);
          score += k === 1 ? 3 : 4;
        } else {
          score += 2;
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
          if (b.stage === 'talk') host({ type: 'tick' }, 50000);
        }
        expect(b.stage).toBe('result');
        expect(b.teams.every((t) => t.score === score)).toBe(true);
        if (!final(b)) host({ type: 'next' }, 6000);
      }
      expect(b.log).toHaveLength(8);
      expect(() => host({ type: 'next' }, 6000)).toThrow();
    }
});
test('Stage and role checks, duplicate voting, departure and tied personal polls', () => {
  const { b, host, act, s, players } = match(6);
  expect(() => act('i2', { type: 'serve' })).toThrow();
  host({ type: 'force' });
  host({ type: 'vote', value: 0 });
  expect(() => host({ type: 'vote', value: 1 })).toThrow();
  expect(() => act('i4', { type: 'lock', value: 0 })).toThrow();
  expect(() => act('i4', { type: 'vote', value: 1 }, 26000)).toThrow();
  removeSeat(s, 'i0');
  departure(b, s, players.slice(1), 'i0', 0, 0, 500);
  expect(b.teams[0].captain).toBe('i2');
  const m = match();
  m.advance(2);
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
    if (power === 'risk') b.teams[0].score = 3;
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
    host({ type: 'tick' }, 50000);
    host({ type: 'tick' }, 50000);
    expect(b.stage).toBe('result');
    expect(b.teams[0].score).toBe(power === 'risk' || power === 'tip' ? 1 : 0);
  }
});

test('Two counters only, optional bluff scores once, missing captains can be bypassed', () => {
  const { b, act, host, advance } = match();
  for (let turn = 0; turn < 3; turn++) {
    advance([0, 3, 5][turn]);
    b.hand = ['shot', 'safe', 'ice'];
    const send = (n: number) => {
      const t = b.teams[n];
      act(t.captain, {
        type: 'serve',
        choice: t.menu[0] ?? t.offers[0],
        card: n === 0 ? 'shot' : undefined,
        custom: n === 0 && turn === 1 ? 'Extra lurig bluff' : undefined,
      });
    };
    send(0);
    send(1);
    if (turn === 2) {
      expect(b.stage).toBe('guess');
      expect(b.teams[1].attacks).toEqual(['shot']);
      break;
    }
    expect(b.stage).toBe('react');
    act(b.teams[1].captain, { type: 'counter', use: true });
    expect(b.teams[1].shields).toBe(1 - turn);
    const q = b.teams[1].question!;
    if (turn === 1) act('i1', { type: 'vote', value: q.bluff! });
    host({ type: 'tick' }, 26000);
    host({ type: 'tick' }, 31000);
    expect(b.teams[0].gain).toEqual(turn === 1 ? 1 : 0);
    host({ type: 'next' }, 6000);
  }
});

test('Table challenge uses all times, protects against repeats and missing players, compares uneven teams fairly', () => {
  const { b, advance, act, host, s } = match(5);
  advance(1);
  const at = b.since + 5000;
  const phase = token(b);
  const vote = { phase, uid: 'i0', value: 200, at };
  readVotes(b, s, [
    { ...vote, phase: 'old' },
    { ...vote, value: 0 },
    { ...vote, value: CHANT_MIN - 1 },
    { ...vote, value: 1.5 },
    { ...vote, at: b.since + WINDOW_MS },
    { ...vote, value: LIMIT + 1 },
    { ...vote, uid: 'foreign' },
  ]);
  expect(b.teams[0].times).toEqual({});
  readVotes(b, s, [vote, { ...vote, value: 10 }]);
  expect(() => host({ type: 'time', value: 100 }, 5100)).toThrow();
  for (const [id, value] of [
    ['i1', 215],
    ['i2', 180],
    ['i3', 200],
    ['i4', 220],
  ] as const)
    act(id, { type: 'time', value }, 6000);
  expect(b.teams.map((t) => t.gain)).toEqual([3, 1]);
  advance(7);
  host({ type: 'time', value: b.pourTarget + 10 }, 6000);
  act('i1', { type: 'time', value: b.pourTarget - 20 }, 6000);
  act('i3', { type: 'time', value: b.pourTarget + 20 }, 6000);
  host({ type: 'tick' }, WINDOW_MS);
  expect(b.teams.map((t) => t.gain)).toEqual([1, 4]);
  expect(b.stage).toBe('result');
});
test('Race departure, tie and no shows', () => {
  const { b, s, players, act, advance, host } = match(6);
  advance(1);
  for (const p of players.slice(0, 5)) act(p.id, { type: 'time', value: 202 }, 3000);
  removeSeat(s, 'i5');
  departure(b, s, players.slice(0, 5), 'i5', 1, 2, b.since + 4000);
  expect(b.teams.map((t) => t.gain)).toEqual([3, 3]);
  advance(7);
  host({ type: 'tick' }, WINDOW_MS);
  expect(b.teams.map((t) => t.gain)).toEqual([0, 0]);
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
  test.setTimeout(215000);
  const safari = await webkit.launch({ channel: undefined });
  const iphone = await safari.newPage({ ...devices['iPhone 13'], baseURL: 'http://127.0.0.1:5173' });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'vibrate', {
      value: (pattern: number[]) => {
        if (!pattern.length) return true;
        document.body.dataset.buzz = String(Number(document.body.dataset.buzz || '0') + 1);
        return true;
      },
    });
  });
  const pages = [
    page,
    ...(await Promise.all(
      [320, 375].map((width) =>
        browser.newPage({
          ...devices['Pixel 5'],
          deviceScaleFactor: 1,
          viewport: { width, height: width === 320 ? 640 : 800 },
        }),
      ),
    )),
    iphone,
  ];
  let code = '';
  for (const [i, p] of pages.entries()) {
    await p.goto(i ? '/?kod=' + code : '/?spel=bar');
    await p.getByLabel('Ditt smeknamn').fill(['Kim', 'Ida', 'Sam', 'Bo'][i]);
    if (!i) await snap(p, 'home');
    const enter = btn(p, i ? 'Gå med i rummet' : 'Skapa spelrum');
    await enter.click();
    const intro = p.getByRole('dialog', { name: 'Vågar du ta risken?' });
    await expect(intro).toBeVisible();
    if (i < 2) {
      if (i === 1) {
        await snap(p, 'sittning');
        await expect(page.getByText('1 av 30 inne')).toBeVisible();
      }
      await btn(p, 'Tillbaka').click();
      await expect(intro).toHaveCount(0);
      await expect(p.getByTestId('room-code')).toHaveCount(0);
      await enter.click();
    }
    await btn(p, 'Jag tar risken').click();
    await p.getByTestId('room-code').waitFor();
    if (!i) code = await p.getByTestId('room-code').innerText();
  }
  await expect(btn(page, 'Starta match')).toBeEnabled();
  await btn(page, 'Ändra').click();
  await page.getByLabel('Namn', { exact: true }).fill('Puben');
  await btn(page, 'Spara bar').click();
  await expect(pages[1].getByText('Puben', { exact: true })).toBeVisible();
  await page.locator('.bar-team[data-own=false]').click({ position: { x: 10, y: 55 } });
  await expect(page.locator('.bar-team[data-own=true]')).toContainText('Sista rundan');
  await btn(page, 'Byt till Puben').click();
  await expect(page.locator('.bar-team[data-own=true]')).toContainText('Puben');
  // Restore auto seating (the captain follows join order within a team).
  await page.getByLabel('Antal barer').selectOption('3');
  await expect(page.locator('.bar-team')).toHaveCount(3);
  await page.getByLabel('Antal barer').selectOption('2');
  await expect(page.locator('.bar-team')).toHaveCount(2);
  await snap(pages[1], 'lobby');
  await expect(btn(page, 'Lämna rummet')).toHaveCount(0);
  await expect(pages[1].getByRole('switch')).toHaveCount(0);
  await btn(pages[1], 'Inställningar').tap();
  const sound = pages[1].getByRole('switch', { name: 'Ljud' });
  await sound.tap();
  await expect(sound).toHaveAttribute('aria-checked', 'true');
  await snap(pages[1], 'settings');
  await btn(pages[1], 'Stäng').tap();
  await btn(iphone, 'Inställningar').tap();
  await expect(iphone.getByRole('switch', { name: 'Vibration' })).toHaveCount(0);
  await expect(btn(iphone, 'Lämna rummet')).toBeVisible();
  await btn(iphone, 'Stäng').tap();
  await btn(page, 'Starta match').click();
  const prompt = 'Vem här skulle bli bäst som DJ på en sittning?';
  await expect(page.locator('.bar-round')).toContainText('Frågelådan');
  await expect(page.locator('body')).toHaveAttribute('data-buzz', '1');
  await expect(btn(pages[1], 'Passa')).toBeInViewport({ ratio: 1 });
  await btn(pages[1], 'Ge mig en idé').tap();
  await expect(pages[1].getByLabel('Din fråga')).not.toHaveValue('');
  await snap(pages[1], 'write');
  await pages[1].getByLabel('Din fråga').fill(prompt);
  await btn(pages[1], 'Skicka frågan').tap();
  await expect(pages[1].getByText('Frågan ligger i lådan!')).toBeVisible();
  await pages[1].reload();
  await expect(pages[1].getByText('Frågan ligger i lådan!')).toBeVisible();
  await expect(page.locator('body')).not.toContainText(prompt);
  await Promise.all([page, pages[2], iphone].map((p) => btn(p, 'Passa').click()));
  for (let k = 0; k < 8; k++) {
    const captains = [2, 4, 6].includes(k) ? pages.slice(2) : pages.slice(0, 2);
    await expect(page.locator('.bar-round')).toContainText(k + 1 + '/8');
    if (k === 0) {
      await expect(page.locator('.bar-cue')).toContainText('Din tur');
      await expect(page.locator('body')).toHaveAttribute('data-buzz', '2');
      await expect(iphone.locator('.bar-cue')).not.toContainText('Din tur');
      await btn(page, 'Inställningar').click();
      const haptics = page.getByRole('switch', { name: 'Vibration' });
      await expect(haptics).toHaveAttribute('aria-checked', 'true');
      await haptics.click();
      await expect(haptics).toHaveAttribute('aria-checked', 'false');
      await btn(page, 'Stäng').click();
      await snap(page, 'start');
      await page.locator('.bar-hand button[data-kind=attack]').click();
      await expect(page.locator('.bar-hand p')).toBeVisible();
      await page.getByRole('heading', { name: 'Alla får samma fråga' }).click();
      await expect(page.locator('.bar-hand p')).toHaveCount(0);
      await page.locator('.bar-hand button[data-kind=attack]').click();
      if (await page.getByLabel('Välj rival').count())
        await page.getByLabel('Välj rival').selectOption({ index: 1 });
    }
    if (k === 1 || k === 7) {
      await expect(pages[1].locator('.bar-tap')).toBeVisible();
      if (k === 1) {
        const chant = await page.locator('.bar-chant').innerText();
        expect(chants).toContain(chant);
        for (const p of pages) await expect(p.locator('.bar-chant')).toHaveText(chant);
      }
      await snap(pages[1], k === 1 ? 'stopwatch' : 'pour');
      await expect(pages[1].locator('.bar-tap')).toBeInViewport({ ratio: 1 });
      await Promise.all(
        pages.map(async (p) => {
          const glass = p.locator('.bar-tap');
          const press = () => (p === page ? glass.click() : glass.tap());
          if (k === 1) await expect(glass).toHaveAccessibleName('Start');
          await press();
          if (k === 1) {
            await expect(glass).toHaveAccessibleName('Stopp');
            await expect(glass).toBeDisabled();
            if (p === page) {
              await p.reload();
              await expect(glass).toHaveAccessibleName('Stopp');
              await expect(glass).toContainText('Stoppa vid ”Skål!”');
              await expect(p.locator('.bar-chant')).toHaveText(
                await iphone.locator('.bar-chant').innerText(),
              );
              await expect(glass.locator('.bar-stopwatch')).not.toHaveText('0,00 s');
            }
            await expect(glass).toBeEnabled();
            await press();
          } else {
            await expect(glass).toContainText('?,?? s');
            await press();
          }
        }),
      );
      await expect(page.getByText(/^Alla tider/)).toBeVisible();
      await expect(btn(page, 'Bekräfta · 1 klunk')).toBeVisible();
      expect((k === 1 ? rituals.host : rituals.win).map(([title]) => title)).toContain(
        await page.locator('.bar-toast h3').innerText(),
      );
      if (k === 1) {
        await expect(iphone.locator('.bar-toast')).toContainText('Kim');
        await snap(pages[1], 'toast');
        const scores = await page.locator('.bar-scores').innerText();
        await btn(page, 'Bekräfta · 1 klunk').click();
        await expect(btn(pages[1], 'Bekräfta · 1 klunk')).toBeVisible();
        await page.reload();
        await expect(btn(page, 'Ångra klunk')).toBeVisible();
        await btn(page, 'Ångra klunk').click();
        await btn(page, 'Bekräfta · 1 klunk').click();
        expect(await page.locator('.bar-scores').innerText()).toBe(scores);
        await page.getByText('Alla tider').click();
        await snap(page, 'race-result');
        await btn(page, 'Nästa runda').click();
      }
      continue;
    }
    for (const p of captains) {
      if (k === 0 && p === page) await p.locator('.bar-hand .arena-primary').click();
      else if (k === 0) await btn(p, 'Vi är redo').click();
      else if (k === 5) {
        await btn(p, 'Skriv tre påståenden').click();
        await p.getByLabel('Sanning 1').fill('Vi har en katt');
        await p.getByLabel('Sanning 2').fill('Vi har badat idag');
        await p.getByLabel('Lögn').fill('Vi är på månen');
        await btn(p, 'Skicka frågan').click();
      } else if (k === 4) {
        await p.locator('.bar-list button').first().click();
        await btn(p, 'Skicka utmaning').click();
      } else {
        await p.locator('.bar-list button').first().click();
        if (k === 3) {
          await p.getByPlaceholder('Hitta på ett falskt svar').fill('En jättegod bluff');
          await snap(p, 'draft');
        }
        await btn(p, k === 2 || k === 6 ? 'Starta omröstning' : 'Skicka frågan').click();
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
      await expect(pages[2].locator('.bar-bans span')).toHaveCount(3);
      await snap(pages[2], 'blind');
    }
    const voters = k === 4 ? pages.slice(0, 2) : pages;
    await expect(voters[0].locator('.bar-answers')).toBeVisible();
    if (k === 0) {
      await expect(iphone.locator('.bar-cue')).toContainText('Din tur');
      await expect(page.locator('body')).toHaveAttribute('data-buzz', '2');
      await snap(pages[1], 'vote');
    }
    await Promise.all(voters.map((p) => p.locator('.bar-answers button').first().click()));
    if (![2, 4, 6].includes(k)) {
      if (k === 0) {
        await expect(btn(page, 'Lås lagets svar')).toBeVisible();
        await page.reload();
      }
      await Promise.all(captains.map((p) => btn(p, 'Lås lagets svar').click()));
    }
    if (k < 7) {
      await expect(btn(page, 'Nästa runda')).toBeVisible();
      if (k === 4) {
        await expect(page.locator('.bar-toast')).toContainText('Sam');
        await expect(iphone.locator('.bar-toast')).toContainText('Bo');
        await btn(page, 'Bekräfta · 1 klunk').click();
      } else await expect(page.locator('.bar-toast')).toHaveCount(0);
      if (k === 3) await snap(page, 'reveal');
      if (k === 2 || k === 6) await expect(page.locator('.bar-own-poll')).toContainText('Sista rundan');
      await btn(page, 'Nästa runda').click();
      if (k === 0) {
        await expect(iphone.getByText('Håll masken!')).toBeVisible();
        await expect(iphone.locator('.bar-grid button')).toHaveCount(0);
        await expect(page.locator('.bar-slip')).toContainText(prompt);
        await expect(page.locator('.bar-grid button')).toHaveCount(2);
        await snap(page, 'mystery');
        await btn(page, 'Ida').click();
        await expect(page.getByText(/Rösten är låst/)).toBeVisible();
        await page.reload();
        await expect(btn(page, 'Bo')).toBeDisabled();
        await btn(pages[2], 'Ida').tap();
        await expect(iphone.getByText('Ida skrev frågan!')).toBeVisible();
        await expect(page.locator('.bar-result')).toContainText('Puben · Ida');
        await snap(pages[1], 'unmask');
        await btn(page, 'Nästa runda').click();
      }
    }
  }
  await expect(btn(page, 'Spela igen')).toBeVisible();
  await expect(page.getByTestId('personal-tab')).toContainText('2 klunkar');
  await expect(iphone.getByTestId('personal-tab')).toContainText('0 klunkar');
  await btn(iphone, 'Bekräfta · 1 klunk').tap();
  await expect(iphone.getByTestId('personal-tab')).toContainText('1 klunk');
  await btn(page, 'Bekräfta · 1 klunk').click();
  await expect(page.getByTestId('personal-tab')).toContainText('3 klunkar');
  await snap(page, 'receipt');
  await btn(page, 'Spela igen').click();
  await Promise.all(pages.map((p) => btn(p, 'Passa').click()));
  await expect(btn(pages[2], 'Vi är redo')).toBeVisible();
  await expect(page.getByText('Sam är kapten')).toBeVisible();
  await btn(page, 'Inställningar').click();
  await expect(page.getByRole('switch', { name: 'Vibration' })).toHaveAttribute('aria-checked', 'false');
  await btn(page, 'Lämna rummet').click();
  await btn(page, 'Lämna matchen').click();
  await expect(btn(pages[1], 'Minst två i varje bar')).toBeVisible();
  for (const p of pages.slice(1)) await p.close();
  await safari.close();
});
