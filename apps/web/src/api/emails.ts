import { emailSchema, type WriteEmail } from '@ask-once/contract';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { request } from './request';

export function sendEmail(email: WriteEmail) {
  return request(emailSchema, 'POST', '/emails', email);
}

export function useSendEmail() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: sendEmail,
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['customers'] }),
        client.invalidateQueries({ queryKey: ['company'] }),
      ]),
  });
}
