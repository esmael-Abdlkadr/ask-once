import type { ExampleKey } from '@ask-once/contract';
import { ChevronDown } from 'lucide-react';
import { useRef } from 'react';
import { useNavigate } from 'react-router';
import { useGoogleIsReady, useSignIn, useSignOut } from '../api/google';
import { useSwitchCompany } from '../api/queries';
import { GoogleButton } from '../ui/google-button';
import styles from './company-menu.module.css';

const examples: { key: ExampleKey; name: string; trade: string }[] = [
  { key: 'cleaning', name: 'Bright Home Cleaning', trade: 'Cleaning' },
  { key: 'repairs', name: 'Northside Repairs', trade: 'Heating and water' },
  { key: 'solar', name: 'Clear Sky Solar', trade: 'Solar' },
];

type CompanyMenuProps = { current: string; isExample: boolean };

export function CompanyMenu({ current, isExample }: CompanyMenuProps) {
  const menu = useRef<HTMLDivElement>(null);

  function close() {
    menu.current?.hidePopover();
  }

  return (
    <div className={styles.company}>
      <button type="button" popoverTarget="companies" className={styles.current}>
        {isExample && <span className={styles.example}>Example company: </span>}
        <span className={styles.name}>{current}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <div ref={menu} id="companies" popover="auto" className={styles.menu}>
        {isExample ? <Examples onDone={close} /> : <OwnCompany onDone={close} />}
      </div>
    </div>
  );
}

function OwnCompany({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate();
  const signOut = useSignOut();
  return (
    <>
      <button
        type="button"
        onClick={() => {
          onDone();
          void navigate('/company');
        }}
      >
        <strong>Your company</strong>
        <span>Name and Gmail</span>
      </button>
      <button
        type="button"
        disabled={signOut.isPending}
        onClick={() => {
          onDone();
          signOut.mutate();
        }}
      >
        <strong>Sign out</strong>
        <span>On this computer and on your phone</span>
      </button>
    </>
  );
}

function Examples({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate();
  const change = useSwitchCompany();
  const signIn = useSignIn();
  const isGoogleReady = useGoogleIsReady();

  async function open(key: ExampleKey) {
    onDone();
    await change.mutateAsync(key);
    await navigate('/weeks/1');
  }

  return (
    <>
      {examples.map(({ key, name, trade }) => (
        <button key={key} type="button" disabled={change.isPending} onClick={() => void open(key)}>
          <strong>{name}</strong>
          <span>{trade}</span>
        </button>
      ))}
      <p>All names and numbers are invented. A company starts new when you open it.</p>
      {isGoogleReady && (
        <div className={styles.own}>
          <strong>Use it for your own company</strong>
          <GoogleButton
            disabled={signIn.isPending}
            onClick={() => {
              signIn.mutate();
            }}
          >
            Sign in with Google
          </GoogleButton>
          {signIn.error && <p role="alert">{signIn.error.message}</p>}
        </div>
      )}
    </>
  );
}
