import { createHash, randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { text } from 'node:stream/consumers';

export const pretendClient = { id: 'pretend-client', secret: 'pretend-secret' };

type Person = { sub: string; email: string; given_name: string };
type Grant = { person: Person; scope: string; challenge: string; returnUrl: string };
type SentEmail = { from: string; to: string; subject: string; words: string };
type SendAnswer = 'sent' | 'refused' | 'failed' | 'broken';

const secondsInAnHour = 3600;

export class PretendGoogle {
  person: Person = { sub: '1001', email: 'mia@example.com', given_name: 'Mia' };
  allowsSending = true;
  sendAnswer: SendAnswer = 'sent';
  now = () => new Date();
  readonly sent: SentEmail[] = [];
  readonly revoked: string[] = [];
  private readonly hasManyPeople: boolean;
  private readonly grants = new Map<string, Grant>();
  private readonly server = createServer((request, response) => {
    void this.answer(request, response);
  });

  constructor(hasManyPeople = false) {
    this.hasManyPeople = hasManyPeople;
  }

  async listen(port = 0): Promise<string> {
    await new Promise<void>((resolve) => this.server.listen(port, '127.0.0.1', resolve));
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }

  close(): void {
    this.server.close();
  }

  allow(page: string): { code: string; state: string } {
    const asked = new URL(page).searchParams;
    const wanted = (asked.get('scope') ?? '').split(' ');
    const code = randomUUID();
    this.grants.set(code, {
      person: this.personFor(asked.get('login_hint')),
      scope: wanted.filter((scope) => this.allowsSending || !scope.includes('gmail')).join(' '),
      challenge: asked.get('code_challenge') ?? '',
      returnUrl: asked.get('redirect_uri') ?? '',
    });
    return { code, state: asked.get('state') ?? '' };
  }

  private personFor(hint: string | null): Person {
    if (!this.hasManyPeople) {
      return this.person;
    }
    const sub = randomUUID();
    return { sub, email: hint ?? `${sub}@example.com`, given_name: 'Hana' };
  }

  private async answer(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1');
    const body = await text(request);
    switch (url.pathname) {
      case '/o/oauth2/v2/auth': {
        const back = new URL(url.searchParams.get('redirect_uri') ?? '');
        back.search = new URLSearchParams(this.allow(url.href)).toString();
        response.writeHead(302, { location: back.href }).end();
        return;
      }
      case '/token':
        this.token(new URLSearchParams(body), response);
        return;
      case '/gmail/v1/users/me/messages/send':
        this.send(body, request.headers.authorization ?? '', response);
        return;
      case '/revoke':
        this.revoked.push(new URLSearchParams(body).get('token') ?? '');
        reply(response, 200, {});
        return;
      case '/sent':
        reply(response, 200, this.sent);
        return;
      default:
        reply(response, 404, {});
    }
  }

  private token(asked: URLSearchParams, response: ServerResponse): void {
    if (
      asked.get('client_id') !== pretendClient.id ||
      asked.get('client_secret') !== pretendClient.secret
    ) {
      reply(response, 401, { error: 'invalid_client' });
      return;
    }
    if (asked.get('grant_type') === 'refresh_token') {
      const key = asked.get('refresh_token') ?? '';
      if (!key.startsWith('refresh-') || this.revoked.includes(key)) {
        reply(response, 400, { error: 'invalid_grant' });
        return;
      }
      reply(response, 200, { access_token: `access-${key}` });
      return;
    }
    const code = asked.get('code') ?? '';
    const grant = this.grants.get(code);
    this.grants.delete(code);
    const challenge = createHash('sha256')
      .update(asked.get('code_verifier') ?? '')
      .digest('base64url');
    if (grant?.challenge !== challenge || grant.returnUrl !== asked.get('redirect_uri')) {
      reply(response, 400, { error: 'invalid_grant' });
      return;
    }
    reply(response, 200, {
      access_token: 'access',
      scope: grant.scope,
      id_token: this.idToken(grant.person),
      ...(grant.scope.includes('gmail') ? { refresh_token: `refresh-${randomUUID()}` } : {}),
    });
  }

  private idToken(person: Person): string {
    const claims = {
      ...person,
      iss: 'https://accounts.google.com',
      aud: pretendClient.id,
      exp: this.now().getTime() / 1000 + secondsInAnHour,
      email_verified: true,
    };
    return `head.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;
  }

  private send(body: string, authorization: string, response: ServerResponse): void {
    if (this.sendAnswer === 'refused' || !authorization.startsWith('Bearer access-refresh-')) {
      reply(response, 401, {});
      return;
    }
    if (this.sendAnswer === 'failed') {
      reply(response, 429, {});
      return;
    }
    const { raw } = JSON.parse(body) as { raw: string };
    this.sent.push(emailIn(Buffer.from(raw, 'base64url').toString('utf8')));
    reply(response, this.sendAnswer === 'broken' ? 503 : 200, { id: randomUUID() });
  }
}

export function emailIn(mime: string): SentEmail {
  const [head = '', body = ''] = mime.split('\r\n\r\n');
  const headers = new Map(
    head
      .replaceAll('\r\n ', ' ')
      .split('\r\n')
      .map((line) => {
        const colon = line.indexOf(': ');
        return [line.slice(0, colon), decoded(line.slice(colon + 2))] as const;
      }),
  );
  return {
    from: headers.get('From') ?? '',
    to: headers.get('To') ?? '',
    subject: headers.get('Subject') ?? '',
    words: Buffer.from(body, 'base64').toString('utf8'),
  };
}

function decoded(header: string): string {
  return header
    .replaceAll('?= =?', '?==?')
    .replaceAll(/=\?UTF-8\?B\?([^?]*)\?=/g, (_, part: string) =>
      Buffer.from(part, 'base64').toString('utf8'),
    );
}

function reply(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
}
