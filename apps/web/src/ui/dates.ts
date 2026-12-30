import { useCompany } from '../api/queries';

export function useDates() {
  const { timeZone } = useCompany();
  const format = (options: Intl.DateTimeFormatOptions) => (moment: string | number) =>
    new Intl.DateTimeFormat('en-GB', { ...options, timeZone }).format(new Date(moment));
  const clock = format({ hour: '2-digit', minute: '2-digit' });
  const weekday = format({ weekday: 'short' });
  const day = format({ day: 'numeric', month: 'long' });
  return {
    clock,
    day,
    dayOfMonth: format({ day: 'numeric' }),
    weekday,
    fullDay: format({ day: 'numeric', month: 'long', year: 'numeric' }),
    month: format({ month: 'long', year: 'numeric' }),
    moment: (value: string | number) => `${weekday(value)} ${clock(value)}`,
    dayAndClock: (value: string | number) => `${weekday(value)} ${day(value)}, ${clock(value)}`,
  };
}
