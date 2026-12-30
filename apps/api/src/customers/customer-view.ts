import {
  amountText,
  limitText,
  moneyText,
  stageText,
  type CustomerPage,
  type CustomerSummary,
  type Deal,
  type Email,
  type EmailState,
  type LiveQuestion,
} from '@ask-once/contract';
import type { SavedEmail } from '../emails/emails.queries.js';
import type { customer, note, pastQuestion } from '../db/schema.js';

type CustomerRow = typeof customer.$inferSelect;
type NoteRow = typeof note.$inferSelect;
type PastRow = typeof pastQuestion.$inferSelect;
type Asked = Pick<PastRow, 'askedAt' | 'answeredAt'>;
type Names = ReadonlyMap<string, string>;

export type CustomerHistory = {
  row: CustomerRow;
  past: readonly PastRow[];
  lastWeek: readonly Asked[];
  live: readonly LiveQuestion[];
  emails: readonly SavedEmail[];
  canSend: boolean;
  ownerId: string;
  deals: readonly Deal[];
  notes: readonly NoteRow[];
  people: Names;
  questions: Names;
};

const emailTitles: Record<EmailState, string> = {
  sending: 'Email on its way',
  sent: 'Email sent',
  failed: 'Email not sent',
  unclear: 'Email, not sure if sent,',
};

export function customerPage(history: CustomerHistory): CustomerPage {
  const { row, past, lastWeek, live, emails, canSend, ownerId } = history;
  const { deals, notes, people, questions } = history;
  const oldestFirst = live.toReversed();
  const emailed = new Set(
    emails.filter(({ state }) => state !== 'failed').map(({ questionId }) => questionId),
  );
  const notSent = canSend ? oldestFirst.filter(({ id }) => !emailed.has(id)) : [];
  return {
    ...customerSummary(row, lastWeek, live, ownerId),
    agreed: [
      ...row.agreed,
      ...oldestFirst.flatMap((asked) => agreedPoint(asked, questions)),
      ...deals.toReversed().flatMap(wonPoint),
    ],
    open: [
      ...oldestFirst.flatMap((asked) => openPoint(asked, ownerId, !notSent.includes(asked))),
      ...row.open,
    ],
    emails: emails.map(emailView),
    notSent: notSent.flatMap(({ id, message }) =>
      message ? [{ questionId: id, by: people.get(message.by) ?? '', words: message.words }] : [],
    ),
    story: [
      ...past.filter(({ weeksAgo }) => weeksAgo === 1).flatMap((asked) => pastStory(asked, people)),
      ...oldestFirst.flatMap((asked) => liveStory(asked, people, canSend, emailed.has(asked.id))),
      ...emails.map(emailStory),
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
  lastWeek: readonly Asked[],
  live: readonly LiveQuestion[],
  ownerId: string,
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
      live.filter(({ waitsFor }) => waitsFor.includes(ownerId)).length,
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

function openPoint(
  { answer, words, askedAt, waitsFor, message }: LiveQuestion,
  ownerId: string,
  isSent: boolean,
): CustomerPage['open'] {
  if (!answer) {
    return [
      { text: words, waitingFor: waitsFor.includes(ownerId) ? 'owner' : 'team', since: askedAt },
    ];
  }
  return message && isSent && !answer.isYes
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
  canSend: boolean,
  isEmailed: boolean,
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
    ...(message && !isEmailed
      ? [
          {
            at: message.at,
            who: canSend ? 'Written, not sent' : 'To the customer',
            words: message.words,
            isRule: false,
          },
        ]
      : []),
  ];
}

function emailStory({ at, by, state, subject, words }: SavedEmail): CustomerPage['story'][number] {
  return {
    at,
    who: `${emailTitles[state]} by ${by}`,
    words: `${subject}. ${words}`,
    isRule: false,
  };
}

function emailView({ id, to, subject, words, by, at, state, problem }: SavedEmail): Email {
  return { id, to, subject, words, by, at, state, problem };
}
