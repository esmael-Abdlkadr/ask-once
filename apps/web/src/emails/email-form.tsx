import { deliveryText, type Company, type CustomerPage } from '@ask-once/contract';
import { useState } from 'react';
import { Link } from 'react-router';
import { useSendEmail } from '../api/emails';
import { refusalIn } from '../api/request';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Form, FormEnd, FormProblem, TextArea, TextField, textOf } from '../ui/form';

export type EmailDraft = { questionId: string | null; words: string };

type EmailFormProps = {
  company: Company;
  customer: CustomerPage;
  draft: EmailDraft;
  onClose: () => void;
};

export function EmailForm({ company, customer, draft, onClose }: EmailFormProps) {
  const send = useSendEmail();
  const [id, setId] = useState(() => crypto.randomUUID());
  const { mailbox } = company;
  const to = customer.email;
  const title = `Email to ${customer.name}`;

  if (!mailbox?.works || !to) {
    return (
      <Dialog title={title} onClose={onClose}>
        {to ? (
          <p>
            First connect your Gmail in <Link to="/company">Your company</Link>.
          </p>
        ) : (
          <p>{customer.name} has no email address yet. Press “Change” and write it there.</p>
        )}
      </Dialog>
    );
  }

  function deliver(form: FormData, address: string) {
    send.mutate(
      {
        id,
        customerId: customer.id,
        questionId: draft.questionId,
        to: address,
        subject: textOf(form, 'subject'),
        words: textOf(form, 'words'),
      },
      {
        onSuccess: ({ state }) => {
          if (state === 'sent') {
            onClose();
          }
          if (state === 'failed') {
            setId(crypto.randomUUID());
          }
        },
      },
    );
  }

  function close() {
    if (!send.isPending) {
      onClose();
    }
  }

  const isUnclear = send.data?.state === 'unclear' || send.data?.state === 'sending';
  const problem = problemOf(send);
  return (
    <Dialog title={title} onClose={close}>
      <Form
        onSave={(form) => {
          deliver(form, to);
        }}
      >
        <p>
          To {to}, from your Gmail {mailbox.address}.
        </p>
        <TextField
          label="Subject"
          name="subject"
          required
          maxLength={150}
          defaultValue={`Message from ${company.name}`}
        />
        <TextArea
          label="Email"
          name="words"
          required
          rows={7}
          maxLength={5_000}
          defaultValue={draft.words}
        />
        <FormProblem error={problem} />
        <FormEnd>
          {!isUnclear && (
            <Button type="submit" disabled={send.isPending}>
              {send.isPending ? 'Sending' : 'Send the email'}
            </Button>
          )}
          <Button look="quiet" disabled={send.isPending} onClick={close}>
            {isUnclear ? 'Close' : 'Cancel'}
          </Button>
        </FormEnd>
      </Form>
    </Dialog>
  );
}

function problemOf({ data, error }: ReturnType<typeof useSendEmail>): Error | null {
  if (error) {
    return refusalIn(error) === null
      ? new Error('We do not know if it was sent. Press send again: it goes out only once.')
      : error;
  }
  return data && data.state !== 'sent' ? new Error(deliveryText(data)) : null;
}
