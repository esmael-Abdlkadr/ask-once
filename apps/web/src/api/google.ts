import {
  googlePageSchema,
  googleResultSchema,
  googleStatusSchema,
  type GoogleReturn,
} from '@ask-once/contract';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { request } from './request';
import { forgetToken, saveToken } from './session';

function goToGoogle({ url }: { url: string }): void {
  location.assign(url);
}

export function useGoogleIsReady(): boolean {
  const { data } = useQuery({
    queryKey: ['google'],
    queryFn: () => request(googleStatusSchema, 'GET', '/google'),
    staleTime: Infinity,
  });
  return data?.isReady ?? false;
}

export function useSignIn() {
  return useMutation({
    mutationFn: () => {
      const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
      return request(googlePageSchema, 'POST', '/google/sign-in', { timeZone });
    },
    onSuccess: goToGoogle,
  });
}

export function useConnectGmail() {
  return useMutation({
    mutationFn: () => request(googlePageSchema, 'POST', '/google/mailbox'),
    onSuccess: goToGoogle,
  });
}

export function useDisconnectGmail() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => request(z.undefined(), 'DELETE', '/mailbox'),
    onSuccess: () => client.invalidateQueries({ queryKey: ['company'] }),
  });
}

export function useGoogleReturn(answer: GoogleReturn | null) {
  return useQuery({
    queryKey: ['google-return', answer?.code],
    queryFn: async () => {
      const result = await request(googleResultSchema, 'POST', '/google/return', answer);
      if (result.kind === 'signedIn') {
        saveToken(result.session.token);
      }
      return result;
    },
    enabled: answer !== null,
    retry: false,
    staleTime: Infinity,
  });
}

export function useSignOut() {
  const client = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: () => request(z.undefined(), 'DELETE', '/session'),
    onSuccess: async () => {
      forgetToken();
      await navigate('/weeks/1');
      await client.resetQueries();
    },
  });
}
