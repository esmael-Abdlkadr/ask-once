const separators = [',', ';', '\t'] as const;

export function readTable(file: string): string[][] {
  const text = file.replace(/^\uFEFF/, '');
  const separator = separatorOf(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let isQuoted = false;

  const endCell = () => {
    row.push(cell.trim());
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.some((value) => value !== '')) {
      rows.push(row);
    }
    row = [];
  };

  for (let at = 0; at < text.length; at += 1) {
    const letter = text.charAt(at);
    if (isQuoted) {
      if (letter !== '"') {
        cell += letter;
      } else if (text.charAt(at + 1) === '"') {
        cell += '"';
        at += 1;
      } else {
        isQuoted = false;
      }
    } else if (letter === '"' && cell.trim() === '') {
      cell = '';
      isQuoted = true;
    } else if (letter === separator) {
      endCell();
    } else if (letter === '\n') {
      endRow();
    } else {
      cell += letter;
    }
  }
  endRow();
  return rows;
}

export function writeTable(rows: readonly (readonly string[])[]): string {
  return rows.map((row) => row.map(safeCell).join(',')).join('\r\n');
}

function separatorOf(text: string): string {
  const [firstLine = ''] = text.replaceAll(/"[^"]*"/g, '').split('\n');
  const [best] = separators
    .map((separator) => ({ separator, times: firstLine.split(separator).length }))
    .toSorted((a, b) => b.times - a.times);
  return best?.separator ?? ',';
}

function safeCell(value: string): string {
  const isFormula = /^[=+\-@\t]/.test(value) && !/^\+?[\d\s().-]+$/.test(value);
  const safe = isFormula ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
