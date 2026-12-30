export function fieldValue(moment: number): string {
  const date = new Date(moment);
  const two = (value: number) => String(value).padStart(2, '0');
  const day = [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join('-');
  return `${day}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

export function nextFullHour(now: number): number {
  const hourMs = 60 * 60 * 1000;
  return (Math.floor(now / hourMs) + 1) * hourMs;
}
