import { taskSchema, type TaskDetails } from '@ask-once/contract';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { request } from './request';

const everyMs = 15_000;

const tasksQuery = queryOptions({
  queryKey: ['tasks'],
  queryFn: () => request(z.array(taskSchema), 'GET', '/tasks'),
  refetchInterval: everyMs,
});

export function useTasks() {
  return useSuspenseQuery(tasksQuery).data;
}

export function useSaveTask() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, details }: { id: string | null; details: TaskDetails }) =>
      id === null
        ? request(taskSchema, 'POST', '/tasks', details)
        : request(taskSchema, 'PUT', `/tasks/${id}`, details),
    onSuccess: refresh,
  });
}

export function useFinishTask() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, isDone }: { id: string; isDone: boolean }) =>
      request(taskSchema, 'PUT', `/tasks/${id}/done`, { isDone }),
    onSettled: refresh,
  });
}

export function useRemoveTask() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) => request(z.undefined(), 'DELETE', `/tasks/${id}`),
    onSuccess: refresh,
  });
}

function useRefresh() {
  const client = useQueryClient();
  return () => client.invalidateQueries(tasksQuery);
}
