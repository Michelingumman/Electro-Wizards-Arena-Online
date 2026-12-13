import { expect, test } from '@playwright/test';
import { inviteUrl } from '../src/utils/party';

test('Live invitations use the public domain while development and preview rooms keep their origin', () => {
  const live = 'https://game.adammichelin.dev';
  for (const origin of [live, 'https://earena.web.app', 'https://earena.firebaseapp.com']) {
    expect(inviteUrl(origin, '07', 'abc+123')).toBe(live + '/?kod=07&r=abc%2B123');
    expect(inviteUrl(origin, '00123')).toBe(live + '/?kod=00123');
  }
  for (const origin of ['http://localhost:5173', 'https://earena--preview-123.web.app']) {
    expect(inviteUrl(origin, '07')).toBe(origin + '/?kod=07');
  }
});

test('Small phone – switch rooms in place, keep nickname and respect reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const home = page.locator('.arena-home');
  const join = page.getByRole('button', { name: 'Gå med', exact: true });
  const nickname = page.getByLabel('Ditt smeknamn');
  await expect(home).toHaveCSS('animation-name', 'none');
  await expect(page.getByRole('button', { name: /Gissa gänget/ })).toBeInViewport({ ratio: 1 });
  await expect(home.locator('.hero-wizard')).toHaveCSS('animation-name','none');
  await page.screenshot({path:'test-results/home-small.png',fullPage:true});
  await page.evaluate(() => document.fonts.ready);
  await nickname.fill('Alva');
  const before = await join.boundingBox();
  await join.click();
  await expect(nickname).toHaveValue('Alva');
  expect((await join.boundingBox())?.y).toBeCloseTo(before!.y);
  await page.getByLabel('Rumskod').fill('07');
  await page.getByRole('button', { name: 'Skapa rum', exact: true }).click();
  await expect(page.getByLabel('Rumskod')).toHaveCount(0);
  await join.click();
  await expect(page.getByLabel('Rumskod')).toHaveValue('07');
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.getByRole('button', {name:'Skapa rum', exact:true}).click();
  await expect(home.locator('.skyline')).toBeVisible();
  await page.screenshot({path:'test-results/home-wide.png'});
  await page.setViewportSize({ width:390, height:844 });
  await page.screenshot({path:'test-results/home.png'});
});

test('Reject incomplete codes and preserve old five-digit invites without truncation', async ({ page }) => {
  await page.goto('/?kod=007');
  await expect(page.getByRole('alert')).toContainText('Ogiltig länk');
  const code = page.getByLabel('Rumskod');
  await expect(code).toHaveValue('');
  await page.getByLabel('Ditt smeknamn').fill('Nina');
  await code.fill('0');
  await page.getByRole('button', { name: 'Gå med i rummet' }).click();
  await expect(page.getByRole('alert')).toContainText('två siffror');
  await page.goto('/?kod=00123');
  await expect(code).toHaveValue('00123');
});

test('A stale mobile lobby retries the same game link once after deployment', async ({ page }) => {
  await page.goto('/?spel=bar');
  await expect(page.getByLabel('Ditt smeknamn')).toBeVisible();
  const retry = () => page.evaluate(() => window.dispatchEvent(new Event('vite:preloadError', { cancelable: true })));
  await Promise.all([page.waitForEvent('framenavigated'), retry()]);
  await expect(page.getByLabel('Ditt smeknamn')).toBeVisible();
  await expect(page).toHaveURL(/\?spel=bar$/);
  expect(await retry()).toBe(true);
});
