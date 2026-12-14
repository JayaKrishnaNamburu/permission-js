import { CodeBlock } from './CodeBlock';
import { CopyButton } from './CopyButton';

const SKILL_INSTALL_COMMAND =
  'npx skills add JayaKrishnaNamburu/permission-js --skill permissionjs';

export function SkillInstall() {
  return (
    <div className="agent-files">
      <CodeBlock
        className="agent-files__code"
        code={SKILL_INSTALL_COMMAND}
        language="sh"
        header={
          <>
            <span className="micro">Agent skill</span>
            <span className="code-panel__meta">SH</span>
            <CopyButton text={SKILL_INSTALL_COMMAND} label="Copy skill install command" />
          </>
        }
      />
      <p className="agent-files__note">Claude Code, Cursor, Codex, OpenCode, and 75+ agents.</p>
    </div>
  );
}
