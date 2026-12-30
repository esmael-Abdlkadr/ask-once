import { askSchema, type Ask, type AskResult, type LiveQuestion } from '@ask-once/contract';
import { z } from 'zod';

const unsentSchema = z.object({
  ask: askSchema,
  state: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('sending') }),
    z.object({ kind: z.literal('offline') }),
    z.object({
      kind: z.literal('needsDetail'),
      missing: z.enum(['customer', 'amount']),
      topicId: z.uuid().nullable(),
    }),
    z.object({ kind: z.literal('refused'), problem: z.string() }),
  ]),
});

export type Unsent = z.infer<typeof unsentSchema>;

type OutboxParts = {
  storage: { read: () => Promise<string | null>; write: (saved: string) => Promise<void> };
  send: (ask: Ask) => Promise<AskResult>;
  problemOf: (error: unknown) => { isTemporary: boolean; text: string };
  onAsked: (question: LiveQuestion) => void;
};

export type Outbox = ReturnType<typeof createOutbox>;

export function createOutbox({ storage, send, problemOf, onAsked }: OutboxParts) {
  const listeners = new Set<() => void>();
  let unsent: readonly Unsent[] = [];
  let running: Promise<void> | null = null;

  async function change(next: readonly Unsent[]): Promise<void> {
    unsent = next;
    listeners.forEach((listener) => {
      listener();
    });
    await storage.write(JSON.stringify(next));
  }

  function setState(id: string, state: Unsent['state']): Promise<void> {
    return change(unsent.map((entry) => (entry.ask.id === id ? { ...entry, state } : entry)));
  }

  async function sendOne({ ask }: Unsent): Promise<void> {
    try {
      const result = await send(ask);
      if (result.kind === 'needsDetail') {
        const { missing, topicId } = result;
        await setState(ask.id, { kind: 'needsDetail', missing, topicId });
        return;
      }
      onAsked(result.question);
      await change(unsent.filter((entry) => entry.ask.id !== ask.id));
    } catch (error) {
      const { isTemporary, text } = problemOf(error);
      await setState(
        ask.id,
        isTemporary ? { kind: 'offline' } : { kind: 'refused', problem: text },
      );
    }
  }

  async function sendAll(): Promise<void> {
    const tried = new Set<Ask>();
    for (;;) {
      const next = unsent.find(({ ask, state }) => isReady(state) && !tried.has(ask));
      if (!next) {
        return;
      }
      tried.add(next.ask);
      await sendOne(next);
    }
  }

  function flush(): Promise<void> {
    running ??= sendAll().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    flush,
    all: () => unsent,
    listen: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    load: async () => {
      const saved = await storage.read();
      const { success, data } = z
        .array(unsentSchema)
        .safeParse(saved === null ? [] : JSON.parse(saved));
      await change(success ? data : []);
    },
    put: async (ask: Ask) => {
      const others = unsent.filter((entry) => entry.ask.id !== ask.id);
      await change([...others, { ask, state: { kind: 'sending' } }]);
      await flush();
    },
    remove: (id: string) => change(unsent.filter(({ ask }) => ask.id !== id)),
    clear: () => change([]),
  };
}

function isReady({ kind }: Unsent['state']): boolean {
  return kind === 'sending' || kind === 'offline';
}
