import { QueryClient } from '@tanstack/react-query';

export const questionClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 2_000 } },
});
