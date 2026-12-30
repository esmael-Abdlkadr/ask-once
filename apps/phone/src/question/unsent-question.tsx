import { useRouter } from 'expo-router';
import { outbox } from '../outbox/outbox';
import type { Unsent } from '../outbox/create-outbox';
import { Button } from '../ui/button';
import { seedOf, Silk } from '../ui/silk';
import { sideSpace } from '../ui/theme';
import { Words } from '../ui/words';
import { MissingDetail } from './missing-detail';
import { usePageWidth } from '../ui/use-page-width';

export function UnsentQuestion({ unsent: { ask, state } }: { unsent: Unsent }) {
  const router = useRouter();
  const width = usePageWidth();
  const wave = (
    <Silk seed={seedOf(ask.id)} width={width - sideSpace * 2} height={110} color="calm" />
  );
  switch (state.kind) {
    case 'sending':
      return (
        <>
          <Words look="title">{ask.words}</Words>
          {wave}
          <Words look="large">One moment…</Words>
        </>
      );
    case 'offline':
      return (
        <>
          <Words look="title">No internet.</Words>
          {wave}
          <Words look="large">Your question is saved. No answer yet.</Words>
          <Words look="soft">“{ask.words}”</Words>
          <Words look="soft">We send it when the internet is back.</Words>
        </>
      );
    case 'needsDetail':
      return <MissingDetail key={state.missing} ask={ask} state={state} />;
    case 'refused':
      return (
        <>
          <Words look="title">This did not work.</Words>
          <Words look="large">{state.problem}</Words>
          <Button
            onPress={() => {
              router.dismissTo('/');
              void outbox.remove(ask.id);
            }}
          >
            Ask in other words
          </Button>
        </>
      );
  }
}
