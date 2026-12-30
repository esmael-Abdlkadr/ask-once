import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useGoogleReturn } from '../api/google';
import problem from '../app/problem.module.css';
import { Button } from '../ui/button';
import { SilkLoader } from '../ui/silk-loader';

export function GoogleReturnPage() {
  const [search] = useSearchParams();
  const code = search.get('code');
  const state = search.get('state');
  const { data, error } = useGoogleReturn(code && state ? { code, state } : null);
  const client = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (!data) {
      return;
    }
    const isBack = data.kind === 'signedIn' && !data.isNew;
    client.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'google-return' });
    void navigate(isBack ? '/weeks/1' : '/company', { replace: true });
  }, [data, client, navigate]);

  if (code && state && !error) {
    return <SilkLoader />;
  }
  return (
    <section className={problem.problem} role="alert">
      <h1>Not connected.</h1>
      <p>{error?.message ?? 'You did not say yes at Google. Nothing changed.'}</p>
      <div>
        <Button
          onClick={() => {
            void navigate('/', { replace: true });
          }}
        >
          Back to the app
        </Button>
      </div>
    </section>
  );
}
