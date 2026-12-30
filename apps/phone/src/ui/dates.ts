export function dates(timeZone: string) {
  const format = (options: Intl.DateTimeFormatOptions) => (moment: string) =>
    new Intl.DateTimeFormat('en-GB', { ...options, timeZone }).format(new Date(moment));
  const clock = format({ hour: '2-digit', minute: '2-digit' });
  const weekday = format({ weekday: 'short' });
  return {
    clock,
    day: format({ day: 'numeric', month: 'long' }),
    moment: (value: string) => `${weekday(value)} ${clock(value)}`,
  };
}
