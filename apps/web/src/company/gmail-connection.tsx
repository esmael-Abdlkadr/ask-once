import type { Mailbox } from '@ask-once/contract';
import { useConnectGmail, useDisconnectGmail } from '../api/google';
import { Button } from '../ui/button';
import { FormProblem } from '../ui/form';
import { GoogleButton } from '../ui/google-button';
import { SilkStrip } from '../ui/silk-strip';
import styles from './gmail-connection.module.css';

export function GmailConnection({ mailbox }: { mailbox: Mailbox | null }) {
  const connect = useConnectGmail();
  const disconnect = useDisconnectGmail();
  const works = mailbox?.works ?? false;
  return (
    <div className={styles.gmail}>
      <SilkStrip seed={17} height={56} color={mailbox ? (works ? 'good' : 'wait') : 'calm'} />
      <p className={styles.state}>{stateOf(mailbox)}</p>
      <p>
        An email goes out only when you press send. Ask Once can send, it cannot read your mail.
      </p>
      <FormProblem error={connect.error ?? disconnect.error} />
      <div className={styles.actions}>
        {!works && (
          <GoogleButton
            disabled={connect.isPending}
            onClick={() => {
              connect.mutate();
            }}
          >
            {mailbox ? 'Connect Gmail again' : 'Connect Gmail'}
          </GoogleButton>
        )}
        {mailbox && (
          <Button
            look="quiet"
            disabled={disconnect.isPending}
            onClick={() => {
              disconnect.mutate();
            }}
          >
            Disconnect
          </Button>
        )}
      </div>
    </div>
  );
}

function stateOf(mailbox: Mailbox | null): string {
  if (!mailbox) {
    return 'Gmail is not connected yet.';
  }
  return mailbox.works
    ? `Emails go out from ${mailbox.address}.`
    : `Gmail does not let us in any more for ${mailbox.address}.`;
}
