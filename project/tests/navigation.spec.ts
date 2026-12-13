import { expect, test } from '@playwright/test';

test('Small phone – switch rooms in place, keep nickname and respect reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const home = page.locator('.arena-home');
  const join = page.getByRole('button', { name: 'Gå med', exact: true });
  const nickname = page.getByLabel('Ditt smeknamn');
  await expect(home).toHaveCSS('animation-name', 'none');
  await expect(page.getByRole('link', { name: /Pubderbyt/ })).toBeInViewport({ ratio: 1 });
  await expect(home.locator('img')).toHaveJSProperty(
    'currentSrc', new URL('/mark.svg', page.url()).href);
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
  await expect(home.locator('img')).toHaveJSProperty('currentSrc', new URL('/arena.webp', page.url()).href);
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
