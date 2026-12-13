import { test, expect, Page } from '@playwright/test';

const btn = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' });
async function open(p: Page, name: string, url: string) {
  await p.goto(url);
  await expect(p.getByText('LOKAL TESTARENA')).toBeVisible();
  await p.getByLabel('Ditt smeknamn').fill(name);
}

test('Gissa gänget – three phones, votes, team score, reconnect, five rounds and rematch',async ({page,browser})=>{
  const b = await browser.newPage({viewport:{width:320,height:640}});
  const c = await browser.newPage({viewport:{width:390,height:844}});
  await open(page,'Linn','/pubderbyt');
  await expect(btn(page,/Gissa gänget/)).toHaveAttribute('aria-pressed','true');
  await btn(page,'Skapa spelrum').click();
  const code = await page.getByTestId('room-code').innerText();
  await page.getByLabel('Spelsätt').selectOption('2');
  await expect(page.getByText('Rävarna')).toBeVisible();
  for (const [guest,name] of [[b,'Tor'],[c,'Sol']] as const) {
    await open(guest,name,'/?kod='+code);
    await btn(guest,'Gå med i rummet').click();
    await expect(page.getByText(name)).toBeVisible();
  }
  await btn(page,'Starta match').click();
  await expect(b.getByText(/Fråga 1 av 5 · Hajarna/)).toBeVisible();
  const old = await b.getByRole('heading',{level:2}).innerText();
  await btn(page,'Byt fråga').click();
  await expect(b.getByRole('heading',{level:2})).not.toHaveText(old);
  const seen = new Set<string>();
  for(let i=1;i<=5;i++){
    await expect(page.getByText('Fråga '+i+' av 5 · Rävarna')).toBeVisible();
    seen.add(await page.getByRole('heading',{level:2}).innerText());
    await btn(page,'Ja').click();
    await btn(page,'Öka').click();
    await btn(page,/Lås gissning · 1 av 3/).click();
    await expect(b.getByRole('status')).toHaveText('1 av 3 har svarat');
    if(i===1){
      await page.reload();
      await expect(page.getByText('Du gissade 1 av 3')).toBeVisible();
      await expect(btn(page,'Ja')).toHaveCount(0);
      await b.screenshot({path:'test-results/quiz.png',animations:'disabled'});
    }
    await Promise.all([b,c].map(async guest=>{
      await btn(guest,'Nej').click();
      if(guest===c) await btn(guest,'Öka').click();
      await btn(guest,/Lås gissning/).click();
    }));
    for(const p of [page,b,c]) {
      await expect(p.getByRole('status')).toHaveText('1 av 3 svarade ja');
      await expect(p.getByText(i+' p',{exact:true})).toBeVisible();
    }
    if(i<5) await btn(page,'Nästa fråga').click();
  }
  expect(seen.size).toBe(5);
  await expect(c.getByText('Rävarna vann!')).toBeVisible();
  await btn(page,'Revansch').click();
  await expect(b.getByRole('status')).toHaveText('0 av 3 har svarat');
  await btn(page,'Inställningar').click();
  await btn(page,'Lämna rummet').click();
  await btn(page,'Lämna matchen').click();
  await expect(btn(b,'Byt fråga')).toBeVisible();
  await b.close(); await c.close();
});
