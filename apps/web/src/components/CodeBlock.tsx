import type { ReactNode } from 'react';
import { highlight } from '../lib/highlight';

interface CodeBlockProps {
  code: string;
  className?: string;
  language?: 'ts' | 'json' | 'sh';
  header?: ReactNode;
  empty?: ReactNode;
}

export function CodeBlock({ code, className, language = 'ts', header, empty }: CodeBlockProps) {
  const classes = className ? `code-panel ${className}` : 'code-panel';
  const tokens = highlight(code, language);

  return (
    <div className={classes}>
      {header ? <div className="code-panel__bar">{header}</div> : null}
      {tokens.length === 0 ? (
        <div className="code-panel__empty">{empty}</div>
      ) : (
        <pre className="code">
          <code>
            {tokens.map((token) =>
              token.type === null ? (
                token.content
              ) : (
                <span className={`tok tok--${token.type}`} key={`${token.type}-${token.offset}`}>
                  {token.content}
                </span>
              ),
            )}
          </code>
        </pre>
      )}
    </div>
  );
}
