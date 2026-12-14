import type { ActionOutput } from '../lib/output';
import { CodeBlock } from './CodeBlock';
import { CopyButton } from './CopyButton';

export function OutputPanel({ output }: { output: ActionOutput | null }) {
  const json = output ? JSON.stringify(output.data, null, 2) : '';

  return (
    <section aria-label="Action output">
      <CodeBlock
        className={output ? 'output' : 'output output--empty'}
        language="json"
        code={json}
        empty="Run the action to see its JSON output."
        header={
          <>
            <span className="micro">Output</span>
            {output ? (
              <>
                <span className={`output__status output__status--${output.tone}`} role="status">
                  {output.status}
                </span>
                <span className="output__time">{output.at}</span>
                <CopyButton text={json} label="Copy output" />
              </>
            ) : (
              <span className="output__status output__status--neutral">Idle</span>
            )}
          </>
        }
      />
    </section>
  );
}
