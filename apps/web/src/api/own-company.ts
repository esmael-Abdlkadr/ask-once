import type { CompanyDetails, MemberDetails } from '@ask-once/contract';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { request } from './request';

function useChange<Input>(change: (input: Input) => Promise<undefined>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['company'] }),
        client.invalidateQueries({ queryKey: ['invites'] }),
        client.invalidateQueries({ queryKey: ['tasks'] }),
      ]),
  });
}

export function useChangeCompany() {
  return useChange((details: CompanyDetails) => request(z.undefined(), 'PUT', '/company', details));
}

export function useAddMember() {
  return useChange((details: MemberDetails) => request(z.undefined(), 'POST', '/members', details));
}

export function useRemoveMember() {
  return useChange((id: string) => request(z.undefined(), 'DELETE', `/members/${id}`));
}
