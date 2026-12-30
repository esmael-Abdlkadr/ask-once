import { deleteItemAsync, getItem, setItem } from 'expo-secure-store';

export const secretStore = {
  read: (key: string): string | null => getItem(key),
  save: (key: string, value: string): void => {
    setItem(key, value);
  },
  remove: (key: string): void => {
    void deleteItemAsync(key);
  },
};
