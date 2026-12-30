import type { Ask, AskResult, LiveQuestion } from '@ask-once/contract';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createOutbox } from './create-outbox';

const ask: Ask = { id: '0b0f3c5e-7a07-4a52-9a37-6f1d2f0f8f11', words: 'Ruth wants 10% off' };
const second: Ask = { id: '6d1b9f0a-53c1-4c39-8d0f-0f3a5c2b7e22', words: 'Tom wants 5% off' };
const question: LiveQuestion = {
  id: ask.id,
  words: ask.words,
  customerId: null,
  topicId: null,
  amount: 10,
  askedBy: ask.id,
  askedAt: '2026-12-14T06:41:00.000Z',
  waitsFor: [],
  reason: null,
  limit: null,
  deal: null,
  answer: null,
  message: null,
};

const noInternet = new Error('no internet');
const send = vi.fn<(sent: Ask) => Promise<AskResult>>();
const onAsked = vi.fn<(asked: LiveQuestion) => void>();
let saved: string | null = null;

function open() {
  return createOutbox({
    storage: {
      read: () => Promise.resolve(saved),
      write: (next) => {
        saved = next;
        return Promise.resolve();
      },
    },
    send,
    problemOf: (error) => ({ isTemporary: error === noInternet, text: String(error) }),
    onAsked,
  });
}

beforeEach(() => {
  saved = null;
  send.mockReset();
  onAsked.mockReset();
});

describe('the outbox', () => {
  it('sends a question and forgets it', async () => {
    send.mockResolvedValue({ kind: 'asked', question });
    const outbox = open();
    await outbox.put(ask);
    expect(onAsked).toHaveBeenCalledWith(question);
    expect(outbox.all()).toEqual([]);
  });

  it('keeps a question without internet, also after a restart', async () => {
    send.mockRejectedValue(noInternet);
    await open().put(ask);
    expect(onAsked).not.toHaveBeenCalled();

    const restarted = open();
    await restarted.load();
    expect(restarted.all()).toEqual([{ ask, state: { kind: 'offline' } }]);

    send.mockResolvedValue({ kind: 'asked', question });
    await restarted.flush();
    expect(send).toHaveBeenLastCalledWith(ask);
    expect(restarted.all()).toEqual([]);
  });

  it('waits for a detail and then sends the same question', async () => {
    send.mockResolvedValueOnce({
      kind: 'needsDetail',
      missing: 'amount',
      topicId: null,
      customerId: null,
    });
    const outbox = open();
    await outbox.put(ask);
    expect(outbox.all()[0]?.state).toMatchObject({ kind: 'needsDetail', missing: 'amount' });
    await outbox.flush();
    expect(send).toHaveBeenCalledTimes(1);

    send.mockResolvedValueOnce({ kind: 'asked', question });
    await outbox.put({ ...ask, amount: 10 });
    expect(send).toHaveBeenLastCalledWith({ ...ask, amount: 10 });
    expect(outbox.all()).toEqual([]);
  });

  it('does not send a refused question again', async () => {
    send.mockRejectedValue(new Error('too short'));
    const outbox = open();
    await outbox.put(ask);
    await outbox.flush();
    expect(send).toHaveBeenCalledTimes(1);
    expect(outbox.all()[0]?.state.kind).toBe('refused');
  });

  it('sends a question that arrives while another one is on its way', async () => {
    const first = Promise.withResolvers<AskResult>();
    send.mockReturnValueOnce(first.promise);
    send.mockResolvedValue({ kind: 'asked', question });
    const outbox = open();
    const both = [outbox.put(ask), outbox.put(second)];
    first.resolve({ kind: 'asked', question });
    await Promise.all(both);
    expect(send.mock.calls.map(([{ id }]) => id)).toEqual([ask.id, second.id]);
    expect(outbox.all()).toEqual([]);
  });
});
