import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

type SentEmail = { from: string; to: string; subject: string; words: string };

const pretendGoogle = process.env.PRETEND_GOOGLE_URL ?? 'http://127.0.0.1:3211';

test.skip(
  process.env.ONLINE_URL !== undefined && process.env.PRETEND_GOOGLE_URL === undefined,
  'The live page talks to the real Google.',
);

async function sentTo(address: string): Promise<SentEmail[]> {
  const emails = (await (await fetch(`${pretendGoogle}/sent`)).json()) as SentEmail[];
  return emails.filter(({ to }) => to === address);
}

async function signIn(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: /^Example company/ }).click();
  await page.getByRole('button', { name: 'Sign in with Google' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your company');
}

async function goTo(page: Page, name: string): Promise<void> {
  await page
    .getByRole('navigation')
    .getByRole('link', { name: new RegExp(`^${name}`) })
    .click();
}

async function connectGmail(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Connect Gmail' }).click();
  await expect(page.getByText(/^Emails go out from/)).toBeVisible();
}

async function addCustomer(page: Page, name: string, email: string): Promise<void> {
  await goTo(page, 'Customers');
  await page.getByRole('button', { name: 'Add a customer' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Name').fill(name);
  await form.getByLabel('Email').fill(email);
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
}

async function companyWithSara(page: Page, request: APIRequestContext, address: string) {
  await signIn(page);
  await connectGmail(page);
  await addCustomer(page, 'Ben', address);
  await goTo(page, 'Team');
  await page.getByRole('button', { name: 'Add a person' }).click();
  await page.getByLabel('First name').fill('Sara');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const card = page.getByRole('listitem').filter({ hasText: 'Sara' });
  await expect(card).toBeVisible();
  const code = ((await card.locator('code').textContent()) ?? '').replace(/\s/g, '');
  const joined = await request.post('/api/sessions', { data: { code } });
  const { token } = (await joined.json()) as { token: string };
  await expect(card.locator('code')).not.toHaveText(`${code.slice(0, 4)} ${code.slice(4)}`);
  return {
    card,
    askAsSara: (words: string) =>
      request.post('/api/questions', {
        headers: { authorization: `Bearer ${token}` },
        data: { id: crypto.randomUUID(), words },
      }),
  };
}

test('opens a private company, connects Gmail and sends an email', async ({ page }) => {
  const address = `ada-${Date.now()}@example.com`;
  await signIn(page);
  await page.getByLabel(/^Company name/).fill('Hill Cleaning');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await connectGmail(page);
  expect(page.url()).not.toContain('code=');

  await goTo(page, 'Last week');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your week starts here.');
  await addCustomer(page, 'Ada', address);
  await page.getByRole('button', { name: 'Write an email' }).click();
  const form = page.getByRole('dialog');
  await expect(form.getByText(`To ${address}`)).toBeVisible();
  await form.getByLabel('Subject').fill('Friday');
  await form.getByLabel('Email', { exact: true }).fill('Hi Ada, we come at 9.');
  await page.route('**/api/emails', async (route) => {
    await expect(form.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(form).toBeVisible();
    await route.continue();
  });
  await form.getByRole('button', { name: 'Send the email' }).click();
  await expect(form).toBeHidden();
  await expect(page.getByText(/^Email sent by/)).toBeVisible();
  expect(await sentTo(address)).toMatchObject([
    { from: /^Hill Cleaning </, subject: 'Friday', words: 'Hi Ada, we come at 9.' },
  ]);

  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ada');
  await page.getByRole('button', { name: 'Hill Cleaning' }).click();
  await page.getByRole('button', { name: /^Sign out/ }).click();
  await expect(page.getByRole('button', { name: /^Example company/ })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Last week');
});

test('answers the team and emails the customer in one step', async ({ page, request }) => {
  const address = `ben-${Date.now()}@example.com`;
  const { card, askAsSara } = await companyWithSara(page, request, address);
  await askAsSara('Can Ben get 15% off?');

  await page.getByRole('link', { name: '1 question waits for you' }).click();
  await expect(page.getByText(`The email goes to ${address}`)).toBeVisible();
  await page.getByLabel(/^Yes/).check();
  await page.getByRole('button', { name: 'Answer Sara and email Ben' }).click();
  await expect(page.getByText(`Your email to ${address} is sent.`)).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nobody waits for you.');
  expect(await sentTo(address)).toHaveLength(1);

  await goTo(page, 'Team');
  await page.getByRole('button', { name: 'Remove Sara' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove Sara' }).click();
  await expect(card).toBeHidden();
});

test('says that no email went out when the connection breaks', async ({ page, request }) => {
  const address = `eva-${Date.now()}@example.com`;
  const { askAsSara } = await companyWithSara(page, request, address);
  await askAsSara('Can Ben get 15% off?');
  await page.route('**/api/questions/*/answer', async (route) => {
    await route.fetch();
    await route.abort();
  });
  await page.getByRole('link', { name: '1 question waits for you' }).click();
  await page.getByRole('button', { name: 'Answer Sara and email Ben' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nobody waits for you.');
  await expect(page.getByText(`The email to ${address} was not sent.`)).toBeVisible();
  expect(await sentTo(address)).toEqual([]);
});

test('an example company has no email and says so', async ({ page }) => {
  await page.goto('/customers');
  await page.getByRole('main').getByRole('listitem').first().getByRole('link').click();
  await expect(page.getByRole('heading', { name: 'What happened' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Write an email' })).toBeHidden();
  await page.goto('/google?error=access_denied');
  await expect(page.getByText('You did not say yes at Google. Nothing changed.')).toBeVisible();
});
