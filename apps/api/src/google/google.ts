import { z, type ZodType } from 'zod';
import { personIn, type GooglePerson } from './id-token.js';

export type GoogleAccess = {
  clientId: string;
  clientSecret: string;
  returnUrl: string;
  pretendUrl?: string | undefined;
};

export type GoogleVisit = {
  state: string;
  challenge: string;
  scopes: readonly string[];
  keepsAccess: boolean;
  hint?: string;
};

export type GoogleGrant = {
  person: GooglePerson;
  scopes: readonly string[];
  refreshToken: string | null;
};

export type ProblemKind = 'refused' | 'failed' | 'unclear';

export class GoogleProblem extends Error {
  constructor(
    readonly kind: ProblemKind,
    message: string,
  ) {
    super(message);
  }
}

const patienceMs = 12_000;

const grantSchema = z.object({
  id_token: z.string(),
  scope: z.string(),
  refresh_token: z.string().optional(),
});
const accessSchema = z.object({ access_token: z.string() });
const sentSchema = z.object({ id: z.string() });

export class Google {
  constructor(private readonly access: GoogleAccess) {}

  pageFor({ state, challenge, scopes, keepsAccess, hint }: GoogleVisit): string {
    const page = new URL(this.address('https://accounts.google.com', '/o/oauth2/v2/auth'));
    page.search = new URLSearchParams({
      client_id: this.access.clientId,
      redirect_uri: this.access.returnUrl,
      response_type: 'code',
      scope: scopes.join(' '),
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      ...(keepsAccess
        ? { access_type: 'offline', prompt: 'consent' }
        : { prompt: 'select_account' }),
      ...(hint ? { login_hint: hint } : {}),
    }).toString();
    return page.href;
  }

  async exchange(code: string, verifier: string, now: Date): Promise<GoogleGrant> {
    const grant = await this.token(grantSchema, {
      grant_type: 'authorization_code',
      code,
      code_verifier: verifier,
      redirect_uri: this.access.returnUrl,
    });
    return {
      person: personIn(grant.id_token, this.access.clientId, now),
      scopes: grant.scope.split(' '),
      refreshToken: grant.refresh_token ?? null,
    };
  }

  async send(refreshToken: string, email: string): Promise<void> {
    const { access_token } = await this.token(accessSchema, {
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });
    const address = this.address(
      'https://gmail.googleapis.com',
      '/gmail/v1/users/me/messages/send',
    );
    const response = await fetch(address, {
      method: 'POST',
      headers: { authorization: `Bearer ${access_token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ raw: Buffer.from(email).toString('base64url') }),
      signal: AbortSignal.timeout(patienceMs),
    }).catch(() => {
      throw new GoogleProblem('unclear', 'Gmail did not answer.');
    });
    if (response.status >= 500) {
      throw new GoogleProblem('unclear', `Gmail answered ${response.status}.`);
    }
    if (!response.ok) {
      const kind = response.status === 401 ? 'refused' : 'failed';
      throw new GoogleProblem(kind, `Gmail answered ${response.status}.`);
    }
    const sent = sentSchema.safeParse(await response.json().catch(() => null));
    if (!sent.success) {
      throw new GoogleProblem('unclear', 'Gmail gave an unknown answer.');
    }
  }

  async forget(refreshToken: string): Promise<void> {
    await fetch(this.address('https://oauth2.googleapis.com', '/revoke'), {
      method: 'POST',
      body: new URLSearchParams({ token: refreshToken }),
      signal: AbortSignal.timeout(patienceMs),
    }).catch(() => undefined);
  }

  private async token<Output>(
    schema: ZodType<Output>,
    request: Record<string, string>,
  ): Promise<Output> {
    const response = await fetch(this.address('https://oauth2.googleapis.com', '/token'), {
      method: 'POST',
      body: new URLSearchParams({
        client_id: this.access.clientId,
        client_secret: this.access.clientSecret,
        ...request,
      }),
      signal: AbortSignal.timeout(patienceMs),
    }).catch(() => {
      throw new GoogleProblem('failed', 'Google did not answer.');
    });
    const answer: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const { success, data } = z.object({ error: z.string() }).safeParse(answer);
      const isRefused = success && data.error === 'invalid_grant';
      throw new GoogleProblem(
        isRefused ? 'refused' : 'failed',
        `Google answered ${response.status}${success ? ` ${data.error}` : ''}.`,
      );
    }
    const read = schema.safeParse(answer);
    if (!read.success) {
      throw new GoogleProblem('failed', 'Google gave an unknown answer.');
    }
    return read.data;
  }

  private address(host: string, path: string): string {
    return `${this.access.pretendUrl ?? host}${path}`;
  }
}
