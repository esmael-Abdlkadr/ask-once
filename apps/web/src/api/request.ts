import { z, type ZodType } from 'zod';
import { savedToken } from './session';

const problemSchema = z.object({ message: z.string() });

export class RequestProblem extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function refusalIn(error: unknown): string | null {
  return error instanceof RequestProblem && error.status >= 400 && error.status < 500
    ? error.message
    : null;
}

export async function request<Output>(
  schema: ZodType<Output>,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<Output> {
  const token = savedToken();
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }).catch(() => {
    throw new RequestProblem(0, 'No connection. Please try again.');
  });
  if (!response.ok) {
    const problem = problemSchema.safeParse(await response.json().catch(() => null));
    throw new RequestProblem(
      response.status,
      problem.success && response.status < 500
        ? problem.data.message
        : 'Something went wrong. Please try again.',
    );
  }
  return schema.parse(response.status === 204 ? undefined : await response.json());
}
