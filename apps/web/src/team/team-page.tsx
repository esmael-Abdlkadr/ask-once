import { useQuery } from '@tanstack/react-query';
import { toString as drawCode } from 'qrcode';
import { useCompany, useInvites } from '../api/queries';
import { PageTitle } from '../ui/page-title';
import { joinLink, phonePage } from './join-link';
import styles from './team-page.module.css';

export function TeamPage() {
  const { members } = useCompany();
  const invites = useInvites();
  return (
    <div className={styles.page}>
      <PageTitle title="Team">
        {phonePage
          ? 'Everybody has their own code. Scan it with a phone, or click it.'
          : 'Everybody has their own code. Scan it with the phone camera, or type the letters in the app.'}
      </PageTitle>
      <ul className={styles.list}>
        {members.map(({ id, name, title }) => (
          <li key={id}>
            <JoinCode code={invites.find(({ memberId }) => memberId === id)?.code ?? ''} />
            <strong>{name}</strong>
            <span>{title}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function JoinCode({ code }: { code: string }) {
  const { data } = useQuery({
    queryKey: ['join-code', code],
    queryFn: () => drawCode(joinLink(code), { type: 'svg', margin: 0 }),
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
