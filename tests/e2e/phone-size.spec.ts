import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 720 }, hasTouch: true, isMobile: true });

const pages = ['weeks/1', 'customers', 'deals', 'tasks', 'rules', 'team', 'waiting'];

test('fits a small phone on every page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  for (const path of pages) {
    await page.goto(`/${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, path).toBe(360);
  }
});

test('opens every page from the bottom menu', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(menu).toBeInViewport({ ratio: 1 });
  for (const name of ['Customers', 'Deals', 'Tasks']) {
    await menu.getByRole('link', { name: new RegExp(`^${name}`) }).tap();
    await expect(heading).toHaveText(name);
  }
  for (const name of ['Rules', 'Team']) {
    await menu.getByRole('button', { name: 'More' }).tap();
    await page.getByRole('link', { name, exact: true }).tap();
    await expect(heading).toHaveText(name);
    await expect(page.getByRole('link', { name, exact: true })).toBeHidden();
  }
});

test('shows one stage of the deals at a time', async ({ page }) => {
  await page.goto('/deals');
  await expect(page.getByRole('region', { name: 'New' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Won' })).toBeHidden();
  await page.getByRole('button', { name: /^Won/ }).tap();
  await expect(page.getByRole('region', { name: 'Won' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'New' })).toBeHidden();
});

test('adds a task with the round button', async ({ page }) => {
  await page.goto('/tasks');
  await page.getByRole('button', { name: 'Add a task' }).tap();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('What to do').fill('Buy soap');
  await sheet.getByRole('button', { name: 'Add the task' }).tap();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('button', { name: 'Buy soap' })).toBeVisible();
});

test('copies the link of a person when the phone cannot share', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => Reflect.deleteProperty(Navigator.prototype, 'share'));
  await page.goto('/team');
  await page.getByRole('button', { name: 'Send the link to Sara' }).tap();
  await expect(page.getByText('Link copied')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/join\?code=\w{8}$/);
});
