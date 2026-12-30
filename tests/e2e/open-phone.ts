import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

export async function openPhone(page: Page, request: APIRequestContext, name: string) {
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
