import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { z, type ZodType } from 'zod';
import { changeSession, currentSession } from './session';

const problemSchema = z.object({ message: z.string() });
const patienceMs = 10_000;

export class RequestProblem extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }

  get isTemporary(): boolean {
    return this.status === 0 || this.status >= 500;
  }
}

function serverUrl(): string {
  if (Platform.OS === 'web') {
    return '';
  }
  const developmentHost = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  return process.env.EXPO_PUBLIC_API_URL ?? `http://${developmentHost}:3200`;
}

export function refusalIn(error: unknown): string | null {
  return error instanceof RequestProblem && error.status >= 400 && error.status < 500
    ? error.message
    : null;
}

export async function request<Output>(
  schema: ZodType<Output>,
  method: 'GET' | 'POST' | 'PUT',
  path: string,
  body?: unknown,
  waitsMs = patienceMs,
): Promise<Output> {
  const token = currentSession()?.token;
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, waitsMs);
  try {
    const response = await fetch(`${serverUrl()}/api${path}`, {
      method,
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }).catch(() => {
      throw new RequestProblem(0, 'No connection. Please try again.');
    });
    if (!response.ok) {
      throw await problemOf(response, token);
    }
    return schema.parse(await response.json());
  } finally {
    clearTimeout(timer);
  }
}

async function problemOf(response: Response, token: string | undefined): Promise<RequestProblem> {
  if (response.status === 401 && token !== undefined && token === currentSession()?.token) {
    changeSession(null);
  }
  const problem = problemSchema.safeParse(await response.json().catch(() => null));
  return new RequestProblem(
    response.status,
    problem.success && response.status < 500
      ? problem.data.message
      : 'Something went wrong. Please try again.',
  );
}
