import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const skillsDir = fileURLToPath(new URL('../skills', import.meta.url));

const folders = readdirSync(skillsDir).filter((entry) =>
  statSync(join(skillsDir, entry)).isDirectory(),
);

if (folders.length === 0) {
  throw new Error('No skill folders found in skills/');
}

for (const folder of folders) {
  const file = join(skillsDir, folder, 'SKILL.md');
  const content = readFileSync(file, 'utf8');
  const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);

  if (!frontmatter) {
    throw new Error(`${folder}: SKILL.md is missing YAML frontmatter`);
  }

  const name = frontmatter[1].match(/^name:\s*(.+)$/m)?.[1]?.trim();
  const description = frontmatter[1].match(/^description:\s*(.+)$/m)?.[1]?.trim();

  if (!name) {
    throw new Error(`${folder}: frontmatter is missing name`);
  }

  if (name !== folder) {
    throw new Error(`${folder}: frontmatter name "${name}" must match the folder name`);
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
    throw new Error(`${folder}: name must use lowercase letters, digits, and single hyphens`);
  }

  if (!description) {
    throw new Error(`${folder}: frontmatter is missing description`);
  }

  if (description.length > 1024) {
    throw new Error(`${folder}: description must be 1024 characters or fewer`);
  }

  console.log(`skill ok: ${name}`);
}
