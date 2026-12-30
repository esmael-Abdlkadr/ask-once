import {
  companySchema,
  customerPageSchema,
  customerSummarySchema,
  inviteSchema,
  liveQuestionSchema,
  ruleDraftSchema,
  ruleSchema,
  sessionSchema,
  weeksSchema,
  type Answer,
  type ExampleKey,
  type ReadRule,
  type TurnOnRule,
} from '@ask-once/contract';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { request } from './request';
import { forgetToken, savedToken, saveToken } from './session';

const firstExample: ExampleKey = 'cleaning';
const waitingEveryMs = 3_000;

async function openExample(example: ExampleKey): Promise<void> {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { token } = await request(sessionSchema, 'POST', '/companies', { example, timeZone });
  saveToken(token);
}

const companyQuery = queryOptions({
  queryKey: ['company'],
  queryFn: async () => {
    if (!savedToken()) {
      await openExample(firstExample);
    }
    return request(companySchema, 'GET', '/company');
  },
});

const waitingQuery = queryOptions({
  queryKey: ['waiting'],
  queryFn: () => request(z.array(liveQuestionSchema), 'GET', '/questions/waiting'),
  refetchInterval: waitingEveryMs,
});

const weeksQuery = queryOptions({
  queryKey: ['weeks'],
  queryFn: () => request(weeksSchema, 'GET', '/weeks'),
  staleTime: Infinity,
});

export function useCompany() {
  return useSuspenseQuery(companyQuery).data;
}

export function useWeeks() {
  return useSuspenseQuery(weeksQuery).data;
}

export function useWaiting() {
  return useSuspenseQuery(waitingQuery).data;
}

export function useCustomers() {
  return useSuspenseQuery({
    queryKey: ['customers'],
    queryFn: () => request(z.array(customerSummarySchema), 'GET', '/customers'),
  }).data;
}

export function useCustomer(id: string) {
  return useSuspenseQuery({
    queryKey: ['customers', id],
    queryFn: () => request(customerPageSchema, 'GET', `/customers/${id}`),
  }).data;
}

export function useInvites() {
  return useSuspenseQuery({
    queryKey: ['invites'],
    queryFn: () => request(z.array(inviteSchema), 'GET', '/invites'),
    staleTime: Infinity,
  }).data;
}

export function useSwitchCompany() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: openExample,
    onSuccess: () => client.resetQueries(),
  });
}

export function useReadRule() {
  return useMutation({
    mutationFn: (rule: ReadRule) => request(ruleDraftSchema, 'POST', '/rules/read', rule),
  });
}

export function useTurnOnRule() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (rule: TurnOnRule) => request(ruleSchema, 'POST', '/rules', rule),
    onSuccess: () => client.invalidateQueries(companyQuery),
  });
}

export function useTurnOffRule() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => request(z.undefined(), 'DELETE', `/rules/${id}`),
    onSuccess: () => client.invalidateQueries(companyQuery),
  });
}

export function useAnswer() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...answer }: Answer & { id: string }) =>
      request(liveQuestionSchema, 'POST', `/questions/${id}/answer`, answer),
    onSettled: () =>
      Promise.all([
        client.invalidateQueries(waitingQuery),
        client.invalidateQueries({ queryKey: ['customers'] }),
      ]),
  });
}

export function startAgain(): void {
  forgetToken();
  location.assign('/');
}
