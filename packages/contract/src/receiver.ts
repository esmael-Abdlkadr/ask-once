import type { Company } from './company.js';
import type { Email, WriteEmail } from './emails.js';
import type { LiveQuestion } from './questions.js';

export type Receiver = { customerId: string; name: string; address: string; from: string };

export function receiverOf(company: Company, question: LiveQuestion): Receiver | null {
  const customer = company.customers.find(({ id }) => id === question.customerId);
  return customer?.email && company.mailbox?.works && !company.isExample
    ? {
        customerId: customer.id,
        name: customer.name,
        address: customer.email,
        from: company.mailbox.address,
      }
    : null;
}

export function lastLine({ isExample, mailbox, me }: Company, receiver: Receiver | null): string {
  if (isExample) {
    return 'This is an example company. Nothing leaves this app.';
  }
  if (receiver) {
    return `The email goes to ${receiver.address} from your Gmail ${receiver.from}.`;
  }
  if (me.role === 'worker') {
    return 'The message is saved. The owner looks at it and sends it.';
  }
  return mailbox?.works
    ? 'There is no email address for this customer, so the message is only saved.'
    : 'Gmail is not connected, so the message is only saved.';
}

export function answerEmail(
  id: string,
  { name }: Company,
  { id: questionId }: LiveQuestion,
  { customerId, address }: Receiver,
  words: string,
): WriteEmail {
  return { id, customerId, questionId, to: address, subject: `Message from ${name}`, words };
}

export function notReached({ id, to, subject, words }: WriteEmail, refusal: string | null): Email {
  return {
    id,
    to,
    subject,
    words,
    by: '',
    at: new Date().toISOString(),
    state: refusal === null ? 'unclear' : 'failed',
    problem:
      refusal === null
        ? 'We do not know if the email was sent. Please look at the page of the customer.'
        : `Your answer is saved, but the email was not sent. ${refusal}`,
  };
}

export function notStartedText({ to }: WriteEmail): string {
  return `The email to ${to} was not sent. Please look at the page of the customer.`;
}

export function answerButton(
  worker: string,
  customer: string | undefined,
  receiver: Receiver | null,
): string {
  if (receiver) {
    return `Answer ${worker} and email ${receiver.name}`;
  }
  return customer ? `Answer ${worker} and save the message` : `Answer ${worker}`;
}

export function deliveryText({ state, to, problem }: Email): string {
  return state === 'sent'
    ? `Your email to ${to} is sent.`
    : (problem ?? 'The email is on its way.');
}
