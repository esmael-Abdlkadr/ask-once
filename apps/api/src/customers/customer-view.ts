import {
  amountText,
  limitText,
  moneyText,
  stageText,
  type CustomerPage,
  type CustomerSummary,
  type Deal,
  type LiveQuestion,
} from '@ask-once/contract';
import type { customer, note, pastQuestion } from '../db/schema.js';

type CustomerRow = typeof customer.$inferSelect;
type NoteRow = typeof note.$inferSelect;
type PastRow = typeof pastQuestion.$inferSelect;
type Names = ReadonlyMap<string, string>;

export type CustomerHistory = {
  row: CustomerRow;
  past: readonly PastRow[];
  live: readonly LiveQuestion[];
  deals: readonly Deal[];
  notes: readonly NoteRow[];
  people: Names;
  questions: Names;
};

export function customerPage(history: CustomerHistory): CustomerPage {
  const { row, past, live, deals, notes, people, questions } = history;
  const lastWeek = past.filter(({ weeksAgo }) => weeksAgo === 1);
  const oldestFirst = live.toReversed();
  return {
    ...customerSummary(row, lastWeek, live),
    agreed: [
      ...row.agreed,
      ...oldestFirst.flatMap((asked) => agreedPoint(asked, questions)),
      ...deals.toReversed().flatMap(wonPoint),
    ],
    open: [...oldestFirst.flatMap(openPoint), ...row.open],
    story: [
      ...lastWeek.flatMap((asked) => pastStory(asked, people)),
      ...oldestFirst.flatMap((asked) => liveStory(asked, people)),
      ...deals.flatMap(dealStory),
      ...notes.map(({ writtenAt, writtenBy, words }) => ({
        at: writtenAt.toISOString(),
        who: people.get(writtenBy) ?? '',
        words,
        isRule: false,
      })),
    ].sort((a, b) => a.at.localeCompare(b.at)),
  };
}

export function customerSummary(
  { since, open, archivedAt, ...row }: CustomerRow,
  lastWeek: readonly PastRow[],
  live: readonly LiveQuestion[],
): CustomerSummary {
  return {
    id: row.id,
    name: row.name,
    about: row.about,
    kind: row.kind,
    phone: row.phone,
    email: row.email,
    address: row.address,
    isArchived: archivedAt !== null,
    since: since.toISOString(),
    waitedMs: lastWeek.reduce(
      (sum, { askedAt, answeredAt }) => sum + answeredAt.getTime() - askedAt.getTime(),
      0,
    ),
    openForOwner:
      open.filter(({ waitingFor }) => waitingFor === 'owner').length +
      live.filter((asked) => !asked.answer && asked.reason !== 'personDecides').length,
  };
}

function agreedPoint(
  { answer, amount, limit, topicId }: LiveQuestion,
  questionOf: Names,
): CustomerPage['agreed'] {
  if (!answer?.isYes || !limit || amount === null || topicId === null) {
    return [];
  }
  const proof = answer.proof
    ? `Rule of ${answer.proof.setBy}: ${limitText(limit).toLowerCase()}`
    : `${answer.by} said yes`;
  return [
    { text: `${questionOf.get(topicId) ?? ''} Yes, ${amountText(limit.unit, amount)}`, proof },
  ];
}

function wonPoint({ stage, title, price }: Deal): CustomerPage['agreed'] {
  return stage === 'won'
    ? [{ text: `${title}, ${moneyText(price)}`, proof: 'The deal that you won' }]
    : [];
}

function dealStory({
  title,
  amount,
  price,
  stage,
  createdAt,
  movedAt,
  lostBecause,
}: Deal): CustomerPage['story'] {
  return [
    { at: createdAt, who: 'New deal', words: `${title}, ${moneyText(amount)}`, isRule: false },
    ...(stage === 'new'
      ? []
      : [
          {
            at: movedAt,
            who: stageText(stage),
            words: lostBecause ? `${title}. ${lostBecause}` : `${title}, ${moneyText(price)}`,
            isRule: false,
          },
        ]),
  ];
}

function openPoint({
  answer,
  words,
  askedAt,
  reason,
  message,
}: LiveQuestion): CustomerPage['open'] {
  if (!answer) {
    return [
      { text: words, waitingFor: reason === 'personDecides' ? 'team' : 'owner', since: askedAt },
    ];
  }
  return message && !answer.isYes
    ? [{ text: message.words, waitingFor: 'customer', since: message.at }]
    : [];
}

function pastStory(
  { askedAt, answeredAt, askedBy, words, answer }: PastRow,
  people: Names,
): CustomerPage['story'] {
  return [
    {
      at: askedAt.toISOString(),
      who: `${people.get(askedBy) ?? ''} asked you`,
      words,
      isRule: false,
    },
    { at: answeredAt.toISOString(), who: 'You', words: answer, isRule: false },
  ];
}

function liveStory(
  { askedAt, askedBy, words, answer, message }: LiveQuestion,
  people: Names,
): CustomerPage['story'] {
  return [
    { at: askedAt, who: people.get(askedBy) ?? '', words, isRule: false },
    ...(answer
      ? [
          {
            at: answer.at,
            who: answer.proof ? 'Your rule' : answer.by,
            words: answer.words ?? (answer.isYes ? 'Yes, you can.' : 'No.'),
            isRule: answer.proof !== null,
          },
        ]
      : []),
    ...(message
      ? [{ at: message.at, who: 'To the customer', words: message.words, isRule: false }]
      : []),
  ];
}
