import type { Ask, Measure } from '@ask-once/contract';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useCompany } from '../api/queries';
import type { Unsent } from '../outbox/create-outbox';
import { outbox } from '../outbox/outbox';
import { Button } from '../ui/button';
import { colors, fonts } from '../ui/theme';
import { Words } from '../ui/words';
import { WhichCustomer } from './which-customer';

type MissingDetailProps = {
  ask: Ask;
  state: Extract<Unsent['state'], { kind: 'needsDetail' }>;
};

const units: Record<Measure['unit'], string> = { percent: '%', dollars: 'dollars', hours: 'hours' };

export function MissingDetail({ ask, state: { missing, topicId } }: MissingDetailProps) {
  const company = useCompany().data;
  if (!company) {
    return <Words look="large">One moment…</Words>;
  }
  if (missing === 'customer') {
    return <WhichCustomer ask={ask} customers={company.customers} />;
  }
  const unit = company.topics.find(({ id }) => id === topicId)?.measure?.unit;
  return <HowMuch ask={ask} unit={unit ? units[unit] : ''} />;
}

function HowMuch({ ask, unit }: { ask: Ask; unit: string }) {
  const [typed, setTyped] = useState('');
  const amount = Number(typed.replace(',', '.'));
  const isClear = typed.trim() !== '' && Number.isFinite(amount) && amount >= 0;
  return (
    <>
      <Words look="title">How much?</Words>
      <Words look="soft">“{ask.words}”</Words>
      <View style={styles.amount}>
        <TextInput
          accessibilityLabel="The number"
          autoFocus
          keyboardType="decimal-pad"
          maxLength={8}
          onChangeText={setTyped}
          style={styles.number}
          value={typed}
        />
        <Words look="large">{unit}</Words>
      </View>
      <Button isDisabled={!isClear} onPress={() => void outbox.put({ ...ask, amount })}>
        Ask
      </Button>
    </>
  );
}

const styles = StyleSheet.create({
  amount: {
    alignItems: 'center',
    borderBottomColor: colors.ink,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 10,
  },
  number: { color: colors.ink, flex: 1, fontFamily: fonts.light, fontSize: 48, height: 74 },
});
