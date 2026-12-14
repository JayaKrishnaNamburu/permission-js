export type CodeTokenKind = 'plain' | 'keyword' | 'string' | 'number' | 'comment' | 'key';

export interface CodeToken {
  kind: CodeTokenKind;
  value: string;
  offset: number;
}

const KEYWORDS = new Set([
  'async',
  'await',
  'const',
  'else',
  'false',
  'let',
  'new',
  'null',
  'return',
  'true',
  'typeof',
  'undefined',
  'var',
]);

function isIdentifierStart(char: string): boolean {
  return /[A-Za-z_$]/.test(char);
}

function isIdentifierPart(char: string): boolean {
  return /[A-Za-z0-9_$]/.test(char);
}

export function tokenizeCode(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let index = 0;

  const push = (kind: CodeTokenKind, value: string, offset: number) => {
    if (!value) {
      return;
    }
    const previous = tokens[tokens.length - 1];

    if (kind === 'plain' && previous?.kind === 'plain') {
      previous.value += value;
      return;
    }

    tokens.push({ kind, value, offset });
  };

  while (index < code.length) {
    const char = code[index];
    if (char === undefined) {
      break;
    }

    if (char === '/' && code[index + 1] === '/') {
      const end = code.indexOf('\n', index);
      const stop = end === -1 ? code.length : end;
      push('comment', code.slice(index, stop), index);
      index = stop;
      continue;
    }

    if (char === "'" || char === '"' || char === '`') {
      let cursor = index + 1;
      while (cursor < code.length) {
        const current = code[cursor];
        if (current === '\\') {
          cursor += 2;
          continue;
        }
        if (current === char) {
          cursor += 1;
          break;
        }
        cursor += 1;
      }
      push('string', code.slice(index, cursor), index);
      index = cursor;
      continue;
    }

    if (/[0-9]/.test(char)) {
      let cursor = index + 1;
      while (cursor < code.length && /[0-9_]/.test(code[cursor] ?? '')) {
        cursor += 1;
      }
      push('number', code.slice(index, cursor), index);
      index = cursor;
      continue;
    }

    if (isIdentifierStart(char)) {
      let cursor = index + 1;
      while (cursor < code.length && isIdentifierPart(code[cursor] ?? '')) {
        cursor += 1;
      }
      const word = code.slice(index, cursor);
      push(KEYWORDS.has(word) ? 'keyword' : 'plain', word, index);
      index = cursor;
      continue;
    }

    push('plain', char, index);
    index += 1;
  }

  return tokens;
}

export function tokenizeJson(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const pattern =
    /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
  let lastIndex = 0;
  let match = pattern.exec(code);

  while (match !== null) {
    if (match.index > lastIndex) {
      const value = code.slice(lastIndex, match.index);
      tokens.push({ kind: 'plain', value, offset: lastIndex });
    }

    const stringValue = match[1];
    const colon = match[2];
    const keyword = match[3];
    const number = match[4];

    if (stringValue !== undefined) {
      tokens.push({
        kind: colon ? 'key' : 'string',
        value: stringValue,
        offset: match.index,
      });
      if (colon) {
        tokens.push({ kind: 'plain', value: colon, offset: match.index + stringValue.length });
      }
    } else if (keyword !== undefined) {
      tokens.push({ kind: 'keyword', value: keyword, offset: match.index });
    } else if (number !== undefined) {
      tokens.push({ kind: 'number', value: number, offset: match.index });
    }

    lastIndex = pattern.lastIndex;
    match = pattern.exec(code);
  }

  if (lastIndex < code.length) {
    tokens.push({ kind: 'plain', value: code.slice(lastIndex), offset: lastIndex });
  }

  return tokens;
}
