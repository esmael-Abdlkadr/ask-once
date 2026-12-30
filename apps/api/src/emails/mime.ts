const longestWord = 45;
const longestLine = 76;

export type OutgoingEmail = {
  from: { name: string; address: string };
  to: string;
  subject: string;
  words: string;
};

export function mimeOf({ from, to, subject, words }: OutgoingEmail): string {
  return [
    `From: ${encoded(from.name)} <${from.address}>`,
    `To: ${to}`,
    `Subject: ${encoded(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    ...linesOf(Buffer.from(words.replaceAll(/\r?\n/g, '\r\n')).toString('base64')),
    '',
  ].join('\r\n');
}

function encoded(text: string): string {
  const parts = Array.from(text).reduce<string[]>(
    (all, letter) => {
      const last = all.at(-1) ?? '';
      return Buffer.byteLength(last + letter) > longestWord
        ? [...all, letter]
        : [...all.slice(0, -1), last + letter];
    },
    [''],
  );
  return parts.map((part) => `=?UTF-8?B?${Buffer.from(part).toString('base64')}?=`).join('\r\n ');
}

function linesOf(text: string): string[] {
  return text.match(new RegExp(`.{1,${longestLine}}`, 'g')) ?? [];
}
