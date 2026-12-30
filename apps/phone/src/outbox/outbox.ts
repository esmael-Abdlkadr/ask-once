import { askResultSchema } from '@ask-once/contract';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { questionClient } from '../api/client';
import { questionKey } from '../api/queries';
import { request, RequestProblem } from '../api/request';
import { createOutbox, type Unsent } from './create-outbox';

const storageKey = 'ask-once.outbox';
const tryAgainMs = 5_000;

export const outbox = createOutbox({
  storage: {
    read: () => AsyncStorage.getItem(storageKey),
    write: (saved) => AsyncStorage.setItem(storageKey, saved),
  },
  send: (ask) => request(askResultSchema, 'POST', '/questions', ask),
  problemOf: (error) => ({
    isTemporary: !(error instanceof RequestProblem) || error.isTemporary,
    text: error instanceof RequestProblem ? error.message : 'Something went wrong.',
  }),
  onAsked: (question) => {
    questionClient.setQueryData(questionKey(question.id), question);
    void questionClient.invalidateQueries({ queryKey: ['mine'] });
  },
});

export function useUnsent(): readonly Unsent[] {
  return useSyncExternalStore(outbox.listen, outbox.all);
}

export function useOutboxSender(): void {
  useEffect(() => {
    const send = () => {
      void outbox.flush();
    };
    const network = Network.addNetworkStateListener(({ isConnected }) => {
      if (isConnected) {
        send();
      }
    });
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        send();
      }
    });
    const timer = setInterval(send, tryAgainMs);
    return () => {
      network.remove();
      app.remove();
      clearInterval(timer);
    };
  }, []);
}
