import {
  companySchema,
  liveQuestionSchema,
  sessionSchema,
  type Answer,
  type LiveQuestion,
} from '@ask-once/contract';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { request } from './request';
import { changeSession } from './session';

const everyMs = 3_000;

export function useCompany() {
  return useQuery({
    queryKey: ['company'],
    queryFn: () => request(companySchema, 'GET', '/company'),
  });
}

export function useWaiting() {
  return useQuery({
    queryKey: ['waiting'],
    queryFn: () => request(z.array(liveQuestionSchema), 'GET', '/questions/waiting'),
    refetchInterval: everyMs,
  });
}

export function useMyQuestions() {
  return useQuery({
    queryKey: ['mine'],
    queryFn: () => request(z.array(liveQuestionSchema), 'GET', '/questions/mine'),
    refetchInterval: everyMs,
  });
}

export function questionKey(id: string) {
  return ['question', id] as const;
}

export function useQuestion(id: string, isOnServer: boolean) {
  return useQuery({
    queryKey: questionKey(id),
    queryFn: () => request(liveQuestionSchema, 'GET', `/questions/${id}`),
    enabled: isOnServer,
    refetchInterval: ({ state }) => (state.data?.answer ? false : everyMs),
  });
}

export function useJoin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => request(sessionSchema, 'POST', '/sessions', { code }),
    onSuccess: (session) => {
      client.clear();
      changeSession(session);
    },
  });
}

export function useAnswer() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...answer }: Answer & { id: string }) =>
      request(liveQuestionSchema, 'POST', `/questions/${id}/answer`, answer),
    onSettled: () => client.invalidateQueries({ queryKey: ['waiting'] }),
  });
}

export function useWriteMessage(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (words: string) =>
      request(liveQuestionSchema, 'POST', `/questions/${id}/message`, { words }),
    onSuccess: (question: LiveQuestion) => {
      client.setQueryData(questionKey(id), question);
    },
  });
}
