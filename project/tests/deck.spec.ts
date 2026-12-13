import { test, expect } from '@playwright/test';

test('Exercise the deck in every applicable mode, with valid hands and turn changes', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('LOKAL TESTARENA')).toBeVisible();
  const result = await page.evaluate(async path => {
    const { playDeck } = await import(path);
    return playDeck();
  }, '/tests/playDeck.ts');
  expect(result.errors).toEqual([]);
  expect(result.tested).toBeGreaterThanOrEqual(123);
});
