import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

async function openWeek(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Last week, 23 questions waited for you.',
  );
}

async function turnOnDiscountRule(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Answer once' }).click();
  await page.getByRole('button', { name: 'Use the example' }).click();
  await expect(page.getByText('4 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Turn on this rule' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Same week, with your rule.');
}

async function openPhone(page: Page, request: APIRequestContext, name: string) {
  await page.getByRole('link', { name: 'Team', exact: true }).click();
  const code = await page
    .getByRole('listitem')
    .filter({ hasText: name })
    .locator('code')
    .innerText();
  const joined = await request.post('/api/sessions', { data: { code: code.replace(' ', '') } });
  const { token } = (await joined.json()) as { token: string };
  return async (words: string) => {
    const asked = await request.post('/api/questions', {
      data: { id: randomUUID(), words },
      headers: { authorization: `Bearer ${token}` },
    });
    expect(asked.ok()).toBe(true);
  };
}

test('plays the week, answers once and tests the rule on an older week', async ({ page }) => {
  await openWeek(page);
  await expect(page.getByText('9 customers. 41 hours until your replies, added up.')).toBeVisible();
  await turnOnDiscountRule(page);
  await expect(
    page.getByText('4 questions answered at once. 19 still waited for you, 15 hours'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Play an older week' }).click();
  await expect(page.getByText('3 of 6 answered at once.')).toBeVisible();
  await expect(page.getByText('said no number, so it asks you')).toBeVisible();
});

test('plays from the start and can be paused', async ({ page }) => {
  await openWeek(page);
  await page.getByRole('button', { name: 'Play the week' }).click();
  await expect(page.getByText('0:01 of 0:20')).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Play the week' })).toBeVisible();
});

test('only the hard question from a phone reaches the owner', async ({ page, request }) => {
  await openWeek(page);
  await turnOnDiscountRule(page);
  const ask = await openPhone(page, request, 'Omar');
  await ask('Ruth wants 10% off. Can I say yes?');
  await ask('Daniel wants 15% off again. Can I say yes?');
  await page.getByRole('link', { name: '1 question waits for you' }).click();
  await expect(page.getByText('Omar asked you')).toBeVisible();
  await expect(page.getByText('“Carpet cleaning” for $320. A yes makes it $272.')).toBeVisible();
  await expect(page.getByLabel('Message to Daniel')).toHaveValue(
    'Hi Daniel, I can do 10%. Is that OK for you?',
  );
  await page.getByRole('button', { name: 'Answer Omar and save the message' }).click();
  await expect(page.getByText('Nobody waits for you.')).toBeVisible();

  await page.getByRole('link', { name: 'Customers', exact: true }).click();
  await page.getByRole('link', { name: /Daniel/ }).click();
  await expect(page.getByText('Waits for the customer since')).toBeVisible();

  await page.getByRole('link', { name: 'Deals', exact: true }).click();
  const offers = page.getByRole('region', { name: 'Offer sent' });
  await expect(offers.getByText('10% off, by your rule')).toBeVisible();
  await expect(offers.getByRole('button', { name: /Ruth/ })).toContainText('$234');
});

test('changes and turns off a rule', async ({ page }) => {
  await openWeek(page);
  await turnOnDiscountRule(page);
  await page.getByRole('link', { name: 'Rules', exact: true }).click();
  await page.getByRole('link', { name: /Can I give a discount/ }).click();
  await page.getByRole('button', { name: 'Say a new rule' }).click();
  await page.getByLabel('Write your answer').fill('Only Sara can say yes, up to 15 percent.');
  await page.getByRole('button', { name: 'Read it' }).click();
  await expect(page.getByText('Only Sara', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Turn on this rule' }).click();
  await expect(page.getByText(/went to Sara/)).toBeVisible();

  await page.getByRole('link', { name: 'Rules', exact: true }).click();
  await expect(page.getByText('Version 2')).toBeVisible();
  await page.getByRole('link', { name: /Can I give a discount/ }).click();
  await page.getByRole('button', { name: 'Turn it off' }).click();
  await expect(page.getByRole('button', { name: 'Hold to answer' })).toBeVisible();
});

test('takes a question that the owner adds', async ({ page }) => {
  await openWeek(page);
  await page.getByRole('link', { name: 'Rules', exact: true }).click();
  await page.getByLabel('A question from your team').fill('Can I order material?');
  await page.getByRole('button', { name: 'Answer it once' }).click();
  await page.getByRole('button', { name: 'Use the example' }).click();
  await page.getByRole('button', { name: 'Turn on this rule' }).click();
  await expect(page.getByRole('link', { name: /Can I order material/ })).toContainText(
    'Up to $200',
  );
});

test('opens another example company', async ({ page }) => {
  await openWeek(page);
  await page.getByRole('button', { name: /Example company/ }).click();
  await page.getByRole('button', { name: /Clear Sky Solar/ }).click();
  await expect(page.getByRole('button', { name: /Clear Sky Solar/ }).first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('questions waited for you');
});
