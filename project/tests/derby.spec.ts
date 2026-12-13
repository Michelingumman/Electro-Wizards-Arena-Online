import { test, expect } from '@playwright/test';

test('Pubderbyt – six teams, skip, reload, tied round, undo, finish, rematch', async ({ page }) => {
  const button = (name: string | RegExp) => page.getByRole('button', { name });
  await page.setViewportSize({ width: 360, height: 680 });
  await page.goto('/');
  await expect(page.getByText('LOKAL TESTARENA')).toBeVisible();
  await page.screenshot({ path: 'test-results/home.png', fullPage: true, animations: 'disabled' });
  await page.getByRole('link', { name: /Pubderbyt/ }).click();
  await button('6').click();
  await page.screenshot({ path: 'test-results/teams.png', fullPage: true, animations: 'disabled' });
  await button('Starta derbyt').click();
  const question = page.getByRole('heading', { level: 2 });
  const first = await question.innerText();
  await button('Byt fråga').click();
  await expect(question).not.toHaveText(first);
  await button('Upp med handen').click();
  await expect(button(/Ge poäng/)).toBeDisabled();
  await button(/Rävarna/).click();
  await button(/Björnarna/).click();
  await page.reload();
  await expect(button(/Björnarna/)).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: 'test-results/derby.png', fullPage: true, animations: 'disabled' });
  await button(/Ge poäng/).click();
  await expect(button(/Rävarna/)).toContainText('1 p');
  await expect(button(/Björnarna/)).toContainText('1 p');
  await button('Rätta senaste poängen').click();
  await button(/Rävarna/).click();
  await button(/Ge poäng/).click();
  await expect(button(/Rävarna/)).toContainText('0 p');
  for (let i = 2; i <= 5; i++) {
    await expect(page.getByText('Fråga ' + i + ' av 5')).toBeVisible();
    await button('Upp med handen').click();
    await button(/Björnarna/).click();
    await button(i < 5 ? /Ge poäng/ : /Visa resultat/).click();
  }
  await expect(question).toHaveText('Björnarna vann!');
  await expect(button(/Björnarna/)).toContainText('5 p');
  await button('Revansch').click();
  await expect(button(/Björnarna/)).toContainText('0 p');
  await button('Börja om').click();
  await button('Avsluta derbyt').click();
  await expect(button('Starta derbyt')).toBeVisible();
});
