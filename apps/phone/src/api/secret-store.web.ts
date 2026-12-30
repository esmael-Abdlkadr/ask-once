export const secretStore = {
  read: (key: string): string | null => localStorage.getItem(key),
  save: (key: string, value: string): void => {
    localStorage.setItem(key, value);
  },
  remove: (key: string): void => {
    localStorage.removeItem(key);
  },
};
