import {
  companySchema,
  emailSchema,
  liveQuestionSchema,
  notReached,
  sessionSchema,
  taskSchema,
  type Answer,
  type Email,
  type LiveQuestion,
  type WriteEmail,
} from '@ask-once/contract';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { refusalIn, request } from './request';
import { changeSession, useSession } from './session';

const everyMs = 3_000;
const tasksEveryMs = 15_000;
const emailPatienceMs = 30_000;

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

export function useMyTasks() {
  const memberId = useSession()?.member.id;
  return useQuery({
    queryKey: ['tasks'],
    queryFn: () => request(z.array(taskSchema), 'GET', '/tasks'),
    refetchInterval: tasksEveryMs,
    select: (tasks) => {
      const mine = tasks.filter(({ assignedTo }) => assignedTo === memberId);
      return [
        ...mine.filter(({ doneAt }) => doneAt === null),
        ...mine.filter(({ doneAt }) => doneAt !== null),
      ];
    },
  });
}

export function useFinishTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isDone }: { id: string; isDone: boolean }) =>
      request(taskSchema, 'PUT', `/tasks/${id}/done`, { isDone }),
    onSettled: () => client.invalidateQueries({ queryKey: ['tasks'] }),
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

type AnswerAndSend = Answer & { id: string; email: WriteEmail | null };

export function useAnswer() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, email, ...answer }: AnswerAndSend): Promise<Email | null> => {
      await request(liveQuestionSchema, 'POST', `/questions/${id}/answer`, answer);
      return (
        email &&
        request(emailSchema, 'POST', '/emails', email, emailPatienceMs).catch((error: unknown) =>
          notReached(email, refusalIn(error)),
        )
      );
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['company'] }),
        client.invalidateQueries({ queryKey: ['waiting'] }),
      ]),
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
