export const phonePage = import.meta.env.VITE_PHONE_PAGE as string | undefined;

export function joinLink(code: string): string {
  return phonePage
    ? `${location.origin}${phonePage}/join?code=${code}`
    : `askonce://join?code=${code}`;
}
