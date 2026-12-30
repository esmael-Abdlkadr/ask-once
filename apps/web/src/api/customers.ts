import {
  customerPageSchema,
  customerSummarySchema,
  importResultSchema,
  type CustomerDetails,
  type CustomerPage,
} from '@ask-once/contract';
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
  type QueryClient,
} from '@tanstack/react-query';
import { z } from 'zod';
import { request } from './request';

const customersKey = ['customers'];

export function useCustomers() {
  return useSuspenseQuery({
    queryKey: customersKey,
    queryFn: () => request(z.array(customerSummarySchema), 'GET', '/customers'),
  }).data;
}

export function useCustomer(id: string) {
  return useSuspenseQuery({
    queryKey: [...customersKey, id],
    queryFn: () => request(customerPageSchema, 'GET', `/customers/${id}`),
  }).data;
}

export function useSaveCustomer() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, details }: { id: string | null; details: CustomerDetails }) =>
      id === null
        ? request(customerPageSchema, 'POST', '/customers', details)
        : request(customerPageSchema, 'PUT', `/customers/${id}`, details),
    onSuccess: (customer) => {
      showCustomer(client, customer);
    },
  });
}

export function useArchiveCustomer(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (isArchived: boolean) =>
      request(customerPageSchema, 'PUT', `/customers/${id}/archive`, { isArchived }),
    onSuccess: (customer) => {
      showCustomer(client, customer);
    },
  });
}

export function useWriteNote(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (words: string) =>
      request(customerPageSchema, 'POST', `/customers/${id}/notes`, { words }),
    onSuccess: (customer) => {
      client.setQueryData([...customersKey, id], customer);
    },
  });
}

export function useImportCustomers() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (customers: readonly CustomerDetails[]) =>
      request(importResultSchema, 'POST', '/customers/import', { customers }),
    onSuccess: () => refreshCustomers(client),
  });
}

export function refreshCustomers(client: QueryClient): Promise<unknown> {
  return Promise.all([
    client.invalidateQueries({ queryKey: customersKey }),
    client.invalidateQueries({ queryKey: ['company'] }),
  ]);
}

function showCustomer(client: QueryClient, customer: CustomerPage): void {
  client.setQueryData([...customersKey, customer.id], customer);
  void refreshCustomers(client);
}
