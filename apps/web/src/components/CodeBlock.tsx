import type { ReactNode } from 'react';
import { type CodeToken, tokenizeCode, tokenizeJson } from '../lib/highlight';

interface CodeBlockProps {
  code: string;
  className?: string;
  language?: 'ts' | 'json' | 'sh';
  header?: ReactNode;
  empty?: ReactNode;
}

export function CodeBlock({ code, className, language = 'ts', header, empty }: CodeBlockProps) {
  const classes = className ? `code-panel ${className}` : 'code-panel';
  const tokens: CodeToken[] =
    language === 'json'
      ? tokenizeJson(code)
      : language === 'sh'
        ? [{ kind: 'plain', value: code, offset: 0 }]
        : tokenizeCode(code);

  return (
    <div className={classes}>
      {header ? <div className="code-panel__bar">{header}</div> : null}
      {tokens.length === 0 ? (
        <div className="code-panel__empty">{empty}</div>
      ) : (
        <pre className="code">
          <code>
            {tokens.map((token) =>
              token.kind === 'plain' ? (
                token.value
              ) : (
                <span className={`tok tok--${token.kind}`} key={`${token.kind}-${token.offset}`}>
                  {token.value}
                </span>
              ),
            )}
          </code>
        </pre>
      )}
    </div>
  );
}
