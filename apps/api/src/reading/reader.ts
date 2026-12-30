import type { Limit, Measure, RuleDraft } from '@ask-once/contract';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { amountsIn } from './amounts.js';
import { LANGUAGE_MODEL, type LanguageModel } from './language-model.js';
import {
  readPlainQuestion,
  type KnownCustomer,
  type KnownTopic,
  type QuestionWords,
} from './plain-question.js';
import { readPlainRule, type RuleWords } from './plain-rule.js';
import { questionPrompt, rulePrompt } from './prompts.js';

const ruleAnswerSchema = z.object({
  kind: z.enum(['limit', 'permission', 'answer']),
  unit: z.enum(['percent', 'dollars', 'hours']).nullable(),
  bound: z.enum(['atMost', 'atLeast']).nullable(),
  value: z.number().nullable(),
  deciderNames: z.array(z.string()),
});

const questionAnswerSchema = z.object({
  topicNumber: z.number().int().nullable(),
  customerName: z.string().nullable(),
  amount: z.number().nullable(),
});

type ReadRule = RuleWords & Pick<RuleDraft, 'readBy'>;
type TopicWithQuestion = KnownTopic & { question: string };

@Injectable()
export class Reader {
  constructor(@Inject(LANGUAGE_MODEL) private readonly model: LanguageModel | null) {}

  async rule(
    question: string,
    spoken: string,
    measure: Measure | null,
    workerNames: readonly string[],
  ): Promise<ReadRule> {
    const plain = readPlainRule(spoken, measure, workerNames);
    const read = await this.model?.ask(
      rulePrompt,
      JSON.stringify({ question, spoken, team: workerNames }),
      ruleAnswerSchema,
    );
    if (!read) {
      return { ...plain, readBy: 'code' };
    }
    const readNames = workerNames.filter((name) => read.deciderNames.includes(name));
    const deciderNames = readNames.length > 0 ? readNames : plain.deciderNames;
    switch (read.kind) {
      case 'limit': {
        const limit = saidLimit(read, spoken, measure);
        return limit
          ? { limit, answer: null, deciderNames, unclear: null, readBy: 'ai' }
          : { ...plain, readBy: 'code' };
      }
      case 'permission':
        return deciderNames.length > 0
          ? { limit: null, answer: null, deciderNames, unclear: null, readBy: 'ai' }
          : { ...plain, readBy: 'code' };
      case 'answer':
        return { limit: null, answer: spoken.trim(), deciderNames, unclear: null, readBy: 'ai' };
    }
  }

  async question(
    words: string,
    topics: readonly TopicWithQuestion[],
    customers: readonly KnownCustomer[],
  ): Promise<QuestionWords> {
    const plain = readPlainQuestion(words, topics, customers);
    if (plain.topicId !== null) {
      return plain;
    }
    const read = await this.model?.ask(
      questionPrompt,
      JSON.stringify({
        words,
        knownQuestions: topics.map(({ question, measure }, index) => ({
          number: index + 1,
          question,
          unit: measure?.unit ?? null,
        })),
        customers: customers.map(({ name }) => name),
      }),
      questionAnswerSchema,
    );
    const topic = read?.topicNumber ? topics[read.topicNumber - 1] : undefined;
    if (!read || !topic) {
      return plain;
    }
    const named = customers.filter(({ name }) => name === read.customerName);
    return {
      topicId: topic.id,
      customerId: plain.customerId ?? (named.length === 1 ? (named[0]?.id ?? null) : null),
      amount: topic.measure && wasSaid(words, topic.measure.unit, read.amount) ? read.amount : null,
    };
  }
}

function saidLimit(
  { unit, bound, value }: z.infer<typeof ruleAnswerSchema>,
  spoken: string,
  measure: Measure | null,
): Limit | null {
  if (!unit || !bound || value === null || (measure && measure.unit !== unit)) {
    return null;
  }
  return wasSaid(spoken, unit, value) ? { unit, bound, value } : null;
}

function wasSaid(words: string, unit: Limit['unit'], value: number | null): boolean {
  return amountsIn(words).some((amount) => amount.unit === unit && amount.value === value);
}
