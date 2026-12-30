import { expect, test } from '@playwright/test';
import { openPhone } from './open-phone.ts';

const widths = [1024, 1100, 1180, 1280, 1366, 1440];
const pages = ['weeks/1', 'customers', 'deals', 'tasks', 'rules', 'team', 'waiting'];

test('fits every laptop while a question waits', async ({ page, request }) => {
  await page.goto('/');
  const ask = await openPhone(page, request, 'Sara');
  await ask('Daniel wants 15% off. Can I say yes?');
  for (const path of pages) {
    await page.goto(`/${path}`);
    await expect(page.getByRole('link', { name: '1 question waits for you' })).toBeVisible();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
          message: `${path} at ${width}`,
        })
        .toBe(width);
    }
  }
});

test('ends the top bar and the deals at the same edge', async ({ page, request }) => {
  await page.goto('/');
  const ask = await openPhone(page, request, 'Sara');
  await ask('Daniel wants 15% off. Can I say yes?');
  await page.goto('/deals');
  await expect(page.getByRole('link', { name: '1 question waits for you' })).toBeVisible();
  const rightOf = async (selector: string) =>
    page
      .locator(selector)
      .last()
      .evaluate((element) => Math.round(element.getBoundingClientRect().right));
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    const edge = width - (width < 1180 ? 28 : 40);
    await expect.poll(() => rightOf('header button[popovertarget=companies]')).toBe(edge);
    await expect.poll(() => rightOf('main section li')).toBe(edge);
  }
});
