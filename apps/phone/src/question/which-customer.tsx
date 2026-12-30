import type { Ask, Company } from '@ask-once/contract';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { outbox } from '../outbox/outbox';
import { colors, fonts } from '../ui/theme';
import { Words } from '../ui/words';

const longList = 8;

type WhichCustomerProps = { ask: Ask; customers: Company['customers'] };

export function WhichCustomer({ ask, customers }: WhichCustomerProps) {
  const [search, setSearch] = useState('');
  const active = customers.filter(({ isArchived }) => !isArchived);
  const shown = active.filter(({ name }) =>
    name.toLowerCase().includes(search.toLowerCase().trim()),
  );
  return (
    <>
      <Words look="title">Which customer?</Words>
      <Words look="soft">“{ask.words}”</Words>
      {active.length > longList && (
        <TextInput
          accessibilityLabel="Search a customer"
          autoCorrect={false}
          onChangeText={setSearch}
          placeholder="Search a name"
          placeholderTextColor={colors.faint}
          style={styles.search}
          value={search}
        />
      )}
      <View>
        {[...shown, { id: null, name: 'No customer' }].map(({ id, name }) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            onPress={() => void outbox.put({ ...ask, customerId: id })}
            style={({ pressed }) => [styles.customer, pressed && styles.pressed]}
          >
            <Words look="large" style={id === null && styles.none}>
              {name}
            </Words>
          </Pressable>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  search: {
    backgroundColor: colors.mist,
    borderRadius: 14,
    color: colors.ink,
    fontFamily: fonts.regular,
    fontSize: 18,
    height: 52,
    paddingHorizontal: 16,
  },
  customer: { borderRadius: 14, marginHorizontal: -14, paddingHorizontal: 14, paddingVertical: 11 },
  pressed: { backgroundColor: colors.mist },
  none: { color: colors.soft },
});
