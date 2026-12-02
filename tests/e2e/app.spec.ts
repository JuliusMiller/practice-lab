import { expect, test, type Page } from '@playwright/test';

/** The visible module. All modules stay mounted, so CSS selectors must be scoped to one. */
const module = (page: Page, name: string) => page.getByRole('region', { name, exact: true });

/** Collects uncaught errors and console errors so every test can assert there were none. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

test('loads every module and keeps the seed in the address bar', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./?seed=e2e');
  await expect(page.getByRole('heading', { name: 'Practice Lab', level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/seed=e2e/);
  const modules: [string, string][] = [
    ['Numerical', 'Numerical reasoning'],
    ['Odd one out', 'Inductive reasoning, odd one out'],
    ['Rule grids', 'Inductive reasoning, rule grids'],
    ['Grid memory', 'Working memory, grid challenge'],
  ];
  for (const [tab, region] of modules) {
    await page.getByRole('link', { name: tab, exact: true }).click();
    await expect(page.getByRole('region', { name: region, exact: true })).toBeVisible();
    await expect(page).toHaveURL(/seed=e2e/);
  }
  expect(errors).toEqual([]);
});

test('numerical: practice feedback, then a timed compact run', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./?seed=e2e#numerical');
  const numerical = module(page, 'Numerical reasoning');
  await numerical.getByRole('button', { name: 'True', exact: true }).click();
  await expect(numerical.locator('.fb')).toContainText('Correct.');
  await expect(numerical.locator('.fb')).toContainText('210 → 231 → 254 → 268');

  await numerical.getByRole('button', { name: 'Timed: 6 min, 18' }).click();
  await expect(numerical.getByRole('timer')).toContainText(/0[56]:\d\d/);
  await expect(numerical.getByText('Statement 1 of 18')).toBeVisible();
  for (const key of ['t', 'f', 'c', 't']) await page.keyboard.press(key);
  await expect(numerical.getByText('Statement 5 of 18')).toBeVisible();
  await numerical.getByRole('button', { name: 'Finish' }).click();
  await expect(numerical.getByRole('heading', { name: 'Result' })).toBeVisible();
  // Statements 1–4 are T, F, C, T: four right
  await expect(numerical.locator('.res .big')).toContainText('4.0');
  expect(errors).toEqual([]);
});

test('odd one out: the same seed gives the same set, another seed a different one', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./?seed=e2e#odd-one-out');
  const oddOneOut = module(page, 'Inductive reasoning, odd one out');
  const first = await oddOneOut.locator('.row9').innerHTML();
  await page.reload();
  expect(await oddOneOut.locator('.row9').innerHTML()).toBe(first);

  await page.keyboard.press('1');
  await expect(oddOneOut.locator('.fb')).toContainText(/Correct\.|Not quite\./);
  await expect(oddOneOut.locator('.row9 .tile.good')).toHaveCount(1);

  await page.getByLabel('Seed', { exact: true }).fill('another');
  await page.getByLabel('Seed', { exact: true }).press('Enter');
  await expect(page).toHaveURL(/seed=another/);
  expect(await oddOneOut.locator('.row9').innerHTML()).not.toBe(first);
  expect(errors).toEqual([]);
});

test('rule grids: select two grids, submit, see the rule, move on', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./?seed=e2e#rule-grids');
  const ruleGrids = module(page, 'Inductive reasoning, rule grids');
  const submit = ruleGrids.getByRole('button', { name: 'Submit' });
  await expect(submit).toBeDisabled();
  await page.keyboard.press('1');
  await page.keyboard.press('2');
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(ruleGrids.locator('.fb')).toContainText('Rule:');
  await expect(ruleGrids.locator('.x4 .xg.good')).toHaveCount(2);
  await page.keyboard.press('Enter');
  await expect(ruleGrids.getByText(/Task 2 · run 1/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('grid memory: a quick try with perfect recall scores 3 of 3', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./?seed=e2e#grid');
  const grid = module(page, 'Working memory, grid challenge');
  await expect(grid.locator('.field .hole').first()).toBeVisible();
  await grid.getByRole('button', { name: 'Quick try: 1 task' }).click();

  const sequence: string[] = [];
  for (let dot = 0; dot < 3; dot++) {
    const lit = grid.locator('.hole.lit');
    await lit.waitFor();
    sequence.push((await lit.getAttribute('aria-label')) ?? '');
    await grid.getByRole('button', { name: 'Yes', exact: true }).click();
  }
  await expect(grid.getByText(/Click the holes in the order/)).toBeVisible();
  for (const label of sequence) await grid.getByRole('button', { name: label, exact: true }).click();
  await expect(grid.getByText('(3 of 3)')).toBeVisible();
  await grid.getByRole('button', { name: 'Submit' }).click();

  await expect(grid.getByRole('heading', { name: 'Result' })).toBeVisible();
  await expect(grid.locator('.gres .big')).toContainText('3 / 3');
  expect(new Set(sequence).size).toBe(3);
  expect(errors).toEqual([]);
});

test('phone width: no sideways scrolling in any module', async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const view of ['numerical', 'odd-one-out', 'rule-grids', 'grid']) {
    await page.goto(`./?seed=e2e#${view}`);
    const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(scroll, view).toBeLessThanOrEqual(client);
  }
  expect(errors).toEqual([]);
});
