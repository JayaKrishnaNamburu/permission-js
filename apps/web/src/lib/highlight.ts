import Prism from 'prismjs';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-typescript';

export type HighlightLanguage = 'ts' | 'json' | 'sh';

export interface HighlightToken {
  type: string | null;
  content: string;
  offset: number;
}

function flattenTokens(
  stream: Prism.TokenStream,
  inheritedType: string | null,
  tokens: HighlightToken[],
  cursor: { offset: number },
): void {
  if (typeof stream === 'string') {
    if (stream) {
      tokens.push({ type: inheritedType, content: stream, offset: cursor.offset });
      cursor.offset += stream.length;
    }
    return;
  }

  if (Array.isArray(stream)) {
    for (const item of stream) {
      flattenTokens(item, inheritedType, tokens, cursor);
    }
    return;
  }

  const alias = Array.isArray(stream.alias) ? stream.alias[0] : stream.alias;
  flattenTokens(stream.content, alias ?? stream.type ?? inheritedType, tokens, cursor);
}

export function highlight(code: string, language: HighlightLanguage): HighlightToken[] {
  const grammar =
    language === 'ts'
      ? Prism.languages.typescript
      : language === 'json'
        ? Prism.languages.json
        : Prism.languages.bash;

  if (!grammar) {
    return code ? [{ type: null, content: code, offset: 0 }] : [];
  }

  const tokens: HighlightToken[] = [];
  flattenTokens(Prism.tokenize(code, grammar), null, tokens, { offset: 0 });
  return tokens;
}
