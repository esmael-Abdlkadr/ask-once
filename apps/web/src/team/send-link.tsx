import { useState } from 'react';
import { joinLink } from './join-link';
import styles from './send-link.module.css';

type SendLinkProps = { name: string; code: string; isMe: boolean };

export function SendLink({ name, code, isMe }: SendLinkProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const url = joinLink(code);

  if (isMe) {
    return (
      <a className={styles.send} href={url} target="_blank" rel="noreferrer">
        Open
      </a>
    );
  }

  async function send() {
    const canShare = 'share' in navigator;
    if (canShare) {
      await navigator.share({ title: 'Ask Once', url });
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(code);
  }

  return (
    <button
      type="button"
      className={styles.send}
      disabled={code === ''}
      aria-label={`Send the link to ${name}`}
      onClick={() => {
        send().catch(() => undefined);
      }}
    >
      {copied === code ? 'Link copied' : 'Send link'}
    </button>
  );
}
