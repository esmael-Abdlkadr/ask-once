import type { Limit } from '@ask-once/contract';

export type Amount = Pick<Limit, 'unit' | 'value'> & { startsAt: number };

const small = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];
const tens = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const numberWord = [...tens, ...small.toReversed(), 'hundred', 'thousand'].join('|');
const spokenNumber = new RegExp(
  `\\b(?:${numberWord})(?:[\\s-]+(?:and\\s+)?(?:${numberWord}))*\\b`,
  'gi',
);

const number = String.raw`\d+(?:,\d{3})*(?:\.\d+)?`;
const patterns = [
  { unit: 'percent', times: 1, pattern: `(${number})\\s*(?:%|percent\\b|per cent\\b)` },
  { unit: 'dollars', times: 1, pattern: `\\$\\s*(${number})` },
  {
    unit: 'dollars',
    times: 1,
    pattern: `(?<!\\$\\s*)(?<![\\d.,])(${number})\\s*(?:dollars?|bucks|usd)\\b`,
  },
  { unit: 'hours', times: 1, pattern: `(${number})\\s*(?:hours?|hrs?)\\b` },
  { unit: 'hours', times: 24, pattern: `(${number})\\s*days?\\b` },
  { unit: 'hours', times: 168, pattern: `(${number})\\s*weeks?\\b` },
] as const;

export function amountsIn(words: string): Amount[] {
  const text = withDigits(words);
  return patterns
    .flatMap(({ unit, times, pattern }) =>
      [...text.matchAll(new RegExp(pattern, 'gi'))].map((match) => ({
        unit,
        value: Number((match[1] ?? '').replaceAll(',', '')) * times,
        startsAt: match.index,
      })),
    )
    .sort((a, b) => a.startsAt - b.startsAt);
}

export function withDigits(words: string): string {
  return words
    .replace(/\b(?:a|an)\s+(?=(?:hour|day|week)\s+(?:before|ahead|earlier|notice))/gi, '1 ')
    .replace(spokenNumber, (spoken) => String(valueOf(spoken)));
}

function valueOf(spoken: string): number {
  let total = 0;
  let current = 0;
  for (const word of spoken.toLowerCase().split(/[\s-]+/)) {
    if (word === 'hundred') {
      current = (current || 1) * 100;
    } else if (word === 'thousand') {
      total += (current || 1) * 1_000;
      current = 0;
    } else if (tens.includes(word)) {
      current += (tens.indexOf(word) + 2) * 10;
    } else if (small.includes(word)) {
      current += small.indexOf(word);
    }
  }
  return total + current;
}
