import type { Company } from '@ask-once/contract';
import { useQuery } from '@tanstack/react-query';
import { toString as drawCode } from 'qrcode';
import { useState } from 'react';
import { useRemoveMember } from '../api/own-company';
import { useCompany, useInvites } from '../api/queries';
import { AddButton } from '../ui/add-button';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { FormEnd, FormProblem } from '../ui/form';
import { Initial } from '../ui/initial';
import { PageTitle } from '../ui/page-title';
import { joinLink, phonePage } from './join-link';
import { MemberForm } from './member-form';
import { SendLink } from './send-link';
import styles from './team-page.module.css';

type Person = Company['members'][number];

export function TeamPage() {
  const { isExample, members, me } = useCompany();
  const invites = useInvites(isExample);
  const [isAdding, setIsAdding] = useState(false);
  const [leaving, setLeaving] = useState<Person | null>(null);
  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <PageTitle title="Team">
          <span className={styles.byCode}>
            {phonePage
              ? 'Everybody has their own code. Scan it with a phone, or click it.'
              : 'Everybody has their own code. Scan it with the phone camera, or type the letters in the app.'}
            {!isExample && ' A code works once, then a new one is here.'}
          </span>
          <span className={styles.byLink}>
            Send everybody their own link. It opens Ask Once on their phone.
            {!isExample && ' A link works once, then a new one is here.'}
          </span>
        </PageTitle>
        {!isExample && (
          <AddButton
            onClick={() => {
              setIsAdding(true);
            }}
          >
            Add a person
          </AddButton>
        )}
      </div>
      <ul className={styles.list}>
        {members
          .filter(({ hasLeft }) => !hasLeft)
          .map((person) => (
            <PersonRow
              key={person.id}
              person={person}
              code={invites.find(({ memberId }) => memberId === person.id)?.code ?? ''}
              isMe={person.id === me.id}
              onRemove={
                isExample || person.id === me.id
                  ? null
                  : () => {
                      setLeaving(person);
                    }
              }
            />
          ))}
      </ul>
      {isAdding && (
        <MemberForm
          onClose={() => {
            setIsAdding(false);
          }}
        />
      )}
      {leaving && (
        <RemoveMember
          person={leaving}
          onClose={() => {
            setLeaving(null);
          }}
        />
      )}
    </div>
  );
}

type PersonRowProps = {
  person: Person;
  code: string;
  isMe: boolean;
  onRemove: (() => void) | null;
};

function PersonRow({ person: { name, title }, code, isMe, onRemove }: PersonRowProps) {
  return (
    <li>
      <Initial name={name} />
      <JoinCode code={code} />
      <strong>{name}</strong>
      <span>{title}</span>
      <SendLink name={name} code={code} isMe={isMe} />
      {onRemove && (
        <Button look="quiet" aria-label={`Remove ${name}`} onClick={onRemove}>
          Remove
        </Button>
      )}
    </li>
  );
}

function RemoveMember({ person: { id, name }, onClose }: { person: Person; onClose: () => void }) {
  const remove = useRemoveMember();
  return (
    <Dialog title={`Remove ${name}?`} onClose={onClose}>
      <p>
        {name} cannot open the app any more. Old answers stay. Open questions and tasks of {name}{' '}
        come to you.
      </p>
      <FormProblem error={remove.error} />
      <FormEnd>
        <Button
          disabled={remove.isPending}
          onClick={() => {
            remove.mutate(id, { onSuccess: onClose });
          }}
        >
          Remove {name}
        </Button>
        <Button look="quiet" onClick={onClose}>
          Cancel
        </Button>
      </FormEnd>
    </Dialog>
  );
}

function JoinCode({ code }: { code: string }) {
  const { data } = useQuery({
    queryKey: ['join-code', code],
    queryFn: () => drawCode(joinLink(code), { type: 'svg', margin: 0 }),
    enabled: code !== '',
    staleTime: Infinity,
  });
  return (
    <>
      <a className={styles.picture} href={joinLink(code)} target="_blank" rel="noreferrer">
        {data && (
          <img src={`data:image/svg+xml,${encodeURIComponent(data)}`} alt={`Code ${code}`} />
        )}
      </a>
      <code>
        {code.slice(0, 4)} {code.slice(4)}
      </code>
    </>
  );
}
