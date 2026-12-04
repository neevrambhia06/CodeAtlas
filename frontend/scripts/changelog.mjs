// Writes content/changelog.json from this repo's git history, for /changelog.
// Run it with `npm run changelog` after committing; the page never invents entries.
// Only the hash, date and subject are kept (no author names or emails).
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../content/changelog.json', import.meta.url));
const SEP = '\x1f';
const log = execFileSync('git', ['log', '--no-merges', `--pretty=format:%H${SEP}%aI${SEP}%s`], { encoding: 'utf8' });

// Conventional commit subjects: "type(scope): message".
const LABEL = { feat: 'Added', fix: 'Fixed' };
const commits = log
  .split('\n')
  .filter(Boolean)
  .map((line) => {
    const [hash, date, subject] = line.split(SEP);
    const m = subject.match(/^(\w+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/);
    const type = m?.[1] ?? null;
    return {
      hash,
      date,
      type,
      scope: m?.[2] ?? null,
      label: (type && LABEL[type]) ?? 'Changed',
      message: m?.[4] ?? subject,
    };
  });

// Real tags only, by the commit they point at.
const tags = {};
for (const line of execFileSync('git', ['tag', '--format=%(objectname) %(refname:short)'], { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean)) {
  const [hash, name] = line.split(' ');
  tags[hash] = name;
}

writeFileSync(out, `${JSON.stringify({ commits, tags }, null, 2)}\n`);
console.log(`changelog: ${commits.length} commits, ${Object.keys(tags).length} tags → content/changelog.json`);
