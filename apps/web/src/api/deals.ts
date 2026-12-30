import { dealSchema, type Deal, type DealDetails, type MoveDeal } from '@ask-once/contract';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { refreshCustomers } from './customers';
import { request } from './request';

const everyMs = 5_000;

const dealsQuery = queryOptions({
  queryKey: ['deals'],
  queryFn: () => request(z.array(dealSchema), 'GET', '/deals'),
  refetchInterval: everyMs,
});

export function useDeals() {
  return useSuspenseQuery(dealsQuery).data;
}

export function useSaveDeal() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, details }: { id: string | null; details: DealDetails }) =>
      id === null
        ? request(dealSchema, 'POST', '/deals', details)
        : request(dealSchema, 'PUT', `/deals/${id}`, details),
    onSuccess: refresh,
  });
}

export function useMoveDeal() {
  const client = useQueryClient();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, ...move }: MoveDeal & { id: string }) =>
      request(dealSchema, 'PUT', `/deals/${id}/stage`, move),
    onMutate: async ({ id, stage }) => {
      await client.cancelQueries(dealsQuery);
      client.setQueryData(dealsQuery.queryKey, (deals: Deal[] | undefined) =>
        deals?.map((deal) => (deal.id === id ? { ...deal, stage } : deal)),
      );
    },
    onSettled: refresh,
  });
}

export function useRemoveDeal() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) => request(z.undefined(), 'DELETE', `/deals/${id}`),
    onSuccess: refresh,
  });
}

function useRefresh() {
  const client = useQueryClient();
  return () => Promise.all([client.invalidateQueries(dealsQuery), refreshCustomers(client)]);
}
