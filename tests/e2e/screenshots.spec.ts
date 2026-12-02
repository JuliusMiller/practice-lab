/**
 * Regenerates the README images: npm run screenshots
 * Uses a fixed seed, so the pictures only change when the app does.
 */
import { test, type Page } from '@playwright/test';

/** A fresh page load (a hash-only change would keep the previous module's state and scroll position). */
async function open(page: Page, view: string) {
  await page.goto('about:blank');
  await page.goto(`./?seed=readme#${view}`);
}

async function shot(page: Page, name: string) {
  await page.mouse.move(0, 0); // no hover effects in the pictures
  await page.screenshot({ path: `docs/screenshots/${name}.png` });
}

test('README screenshots', async ({ page }) => {
  test.setTimeout(60_000);

  await open(page, 'numerical');
  await page.getByRole('button', { name: 'True', exact: true }).click();
  await shot(page, 'numerical');

  await open(page, 'odd-one-out');
  await page.locator('.row9 .tile').first().waitFor();
  await page.keyboard.press('3');
  await shot(page, 'odd-one-out');

  await open(page, 'rule-grids');
  await page.locator('.x4 .xg').first().waitFor();
  for (const key of ['1', '4', 'Enter']) await page.keyboard.press(key);
  await shot(page, 'rule-grids');

  await open(page, 'grid');
  await page.getByRole('button', { name: 'Quick try: 1 task' }).click();
  const sequence: string[] = [];
  for (let dot = 0; dot < 3; dot++) {
    const lit = page.locator('.hole.lit');
    await lit.waitFor();
    sequence.push((await lit.getAttribute('aria-label')) ?? '');
    const yes = page.getByRole('button', { name: 'Yes', exact: true });
    await yes.waitFor();
    if (dot === 1) await shot(page, 'grid-question');
    await yes.click();
  }
  await page.getByText(/Click the holes in the order/).waitFor();
  await page.getByRole('button', { name: sequence[0], exact: true }).click();
  await page.getByRole('button', { name: sequence[1], exact: true }).click();
  await shot(page, 'grid-recall');

  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'rule-grids');
  await page.locator('.xstage').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await shot(page, 'phone');
});
