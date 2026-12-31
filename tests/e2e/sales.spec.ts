import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, name: string): Promise<void> {
  await page.goto('/');
  await page
    .getByRole('navigation')
    .getByRole('link', { name: new RegExp(`^${name}`) })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
}

test('adds a customer, changes the phone and archives them', async ({ page }) => {
  await open(page, 'Customers');
  await page.getByRole('button', { name: 'Add a customer' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Name').fill('Hana');
  await form.getByLabel('Email').fill('hana@example.com');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hana');

  await page.getByRole('button', { name: 'Change' }).click();
  await form.getByLabel('Phone').fill('+1 212 555 0199');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
  await expect(page.getByRole('link', { name: '+1 212 555 0199' })).toBeVisible();

  await page.getByLabel('Write a note').fill('She called and wants a price.');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('She called and wants a price.')).toBeVisible();

  await page.getByRole('button', { name: 'Archive' }).click();
  await expect(page.getByRole('button', { name: 'Bring back' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to customers' }).click();
  await expect(page.getByRole('link', { name: /Hana/ })).toBeHidden();
  await page.getByRole('button', { name: /Archived/ }).click();
  await expect(page.getByRole('link', { name: /Hana/ })).toBeVisible();
});

test('brings in customers from a file and downloads the list', async ({ page }) => {
  await open(page, 'Customers');
  await page.getByRole('button', { name: 'Bring in a file' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'customers.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      'First name;Last name;Mobile\nAda;Hill;+1 212 555 0181\n;;+1 212 555 0182\nMaria;;+1 212 555 0110\n',
    ),
  });
  await expect(dialog.getByText('Ada Hill')).toBeVisible();
  await expect(dialog.getByText('We leave out 1 line. Line 3')).toBeVisible();
  await dialog.getByRole('button', { name: 'Bring in 2' }).click();
  await expect(
    dialog.getByText('1 new customer is in your list. 1 was already here.'),
  ).toBeVisible();
  await dialog.getByRole('button', { name: 'Show my customers' }).click();
  await page.getByLabel('Search customers').fill('ada');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);

  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  expect((await downloading).suggestedFilename()).toBe('customers.csv');
});

test('makes a deal for somebody new and drags it to won', async ({ page }) => {
  await open(page, 'Deals');
  await page.getByRole('button', { name: 'Add a deal' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Name').fill('Jonas');
  await form.getByLabel('What is it about?').fill('Two offices');
  await form.getByLabel('Price in dollars').fill('700');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();

  const card = page.getByRole('region', { name: 'New' }).getByText('Two offices');
  await expect(card).toBeVisible();
  await card.dragTo(page.getByRole('region', { name: 'Won' }));
  await expect(page.getByRole('region', { name: 'Won' }).getByText('Two offices')).toBeVisible();

  await page.getByRole('link', { name: 'Customers', exact: true }).click();
  await page.getByRole('link', { name: /Jonas/ }).click();
  await expect(page.getByText('From: The deal that you won')).toBeVisible();
});

test('asks why a deal is lost', async ({ page }) => {
  await open(page, 'Deals');
  const lost = page.getByRole('region', { name: 'Lost' });
  await page.getByText('Windows, inside and outside').dragTo(lost);
  await page.getByRole('dialog').getByRole('textbox').fill('He does it himself');
  await page.getByRole('button', { name: 'Move to Lost' }).click();
  await expect(lost.getByText('He does it himself')).toBeVisible();
});

test('adds a task, reminds in time and finishes it', async ({ page }) => {
  await page.clock.install();
  await open(page, 'Tasks');
  await page.getByLabel('What to do').fill('Order new gloves');
  await page.getByRole('button', { name: 'Add the task' }).click();
  const task = page.getByRole('checkbox', { name: 'Order new gloves' });
  await expect(task).not.toBeChecked();

  const reminder = page.getByRole('alert').filter({ hasText: 'Order new gloves' });
  const otherReminder = page.getByRole('alert').filter({ hasNotText: 'Order new gloves' });
  await page.addLocatorHandler(otherReminder, async () => {
    await otherReminder.getByRole('button', { name: 'Close' }).click();
  });
  await page.clock.fastForward('01:00:10');
  await expect(reminder).toBeVisible();
  await reminder.getByRole('button', { name: 'Done' }).click();
  await expect(reminder).toBeHidden();
  await expect(task).toBeChecked();
});
