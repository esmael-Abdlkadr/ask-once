import { expect, test } from '@playwright/test';

test.skip(!process.env.ONLINE_URL, 'The phone page is only in the online build.');

test('a visitor is Sara on the phone page and Mia answers the hard question', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Answer once' }).click();
  await page.getByRole('button', { name: 'Use the example' }).click();
  await page.getByRole('button', { name: 'Turn on this rule' }).click();
  await page.getByRole('link', { name: 'Team', exact: true }).click();

  const opening = context.waitForEvent('page');
  await page.getByRole('listitem').filter({ hasText: 'Sara' }).getByRole('link').click();
  const phone = await opening;
  await phone.getByRole('button', { name: 'Open' }).click();

  await phone.getByRole('button', { name: 'Your tasks (1)' }).click();
  const task = phone.getByRole('checkbox', { name: 'Take photos of the flats' });
  await task.click();
  await expect(task).toBeChecked();
  await phone.getByRole('button', { name: 'Back' }).click();

  await phone.getByLabel('Type your question').last().fill('Ruth wants 10% off. Can I say yes?');
  await phone.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(phone.getByText('Yes, you can.')).toBeVisible();
  await phone.getByRole('button', { name: 'Back' }).click();

  await phone.getByLabel('Type your question').last().fill('Daniel wants 15% off. Can I say yes?');
  await phone.getByRole('button', { name: 'Ask', exact: true }).last().click();
  await expect(phone.getByText('Mia has to decide.')).toBeVisible();

  await page.getByRole('link', { name: '1 question waits for you' }).click();
  await page.getByRole('button', { name: /Answer Sara/ }).click();
  await expect(phone.getByText(/No\b.*10%/).first()).toBeVisible();
});
