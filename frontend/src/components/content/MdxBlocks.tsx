import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Info, TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { cn } from '@/lib/cn';

/* Building blocks for the MDX docs and guides (see mdx-components.tsx). */

const LANGUAGE: Record<string, string> = {
  ts: 'TypeScript',
  tsx: 'TypeScript',
  js: 'JavaScript',
  py: 'Python',
  python: 'Python',
  bash: 'Terminal',
  sh: 'Terminal',
  json: 'JSON',
  sql: 'SQL',
  diff: 'Diff',
};

type CodeProps = { className?: string; children?: ReactNode };

/** The text and language of a fenced block: MDX renders it as <pre><code className="language-x">. */
export function fenceOf(
  node: ReactNode
): { code: string; lang?: string } | null {
  if (!isValidElement(node)) return null;
  const code = (node as ReactElement<{ children?: ReactNode }>).props.children;
  if (!isValidElement(code)) return null;
  const { className, children } = (code as ReactElement<CodeProps>).props;
  return {
    code:
      typeof children === 'string'
        ? children.replace(/\n$/, '')
        : String(children ?? ''),
    lang: className?.match(/language-(\w+)/)?.[1],
  };
}

/** A fenced code block: CodeBlock with its copy button, titled by language. */
export function MdxPre(props: { children?: ReactNode }) {
  const fence = fenceOf(<pre {...props} />);
  if (!fence) return <pre {...props} />;
  return (
    <CodeBlock
      code={fence.code}
      language={fence.lang}
      filename={fence.lang ? (LANGUAGE[fence.lang] ?? fence.lang) : undefined}
      className="my-6"
    />
  );
}

/** Lines only in `a` and lines only in `b`, by a longest-common-subsequence diff (1-based). */
function changedLines(a: string[], b: string[]) {
  const dp = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0)
  );
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i][j] =
        a[i] === b[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const removed: number[] = [];
  const added: number[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) removed.push(++i);
    else added.push(++j);
  }
  while (i < a.length) removed.push(++i);
  while (j < b.length) added.push(++j);
  return { removed, added };
}

/**
 * A fix, before and after. Put two fenced blocks inside: the code as it is,
 * then as it should be. Changed lines are worked out and marked − and +.
 */
export function Fix({ file, children }: { file: string; children: ReactNode }) {
  const [before, after] = Children.toArray(children)
    .map(fenceOf)
    .filter(Boolean) as {
    code: string;
    lang?: string;
  }[];
  if (!before || !after) return null;
  const { removed, added } = changedLines(
    before.code.split('\n'),
    after.code.split('\n')
  );
  return (
    <div className="my-6 flex flex-col gap-3">
      <CodeBlock
        code={before.code}
        language={before.lang}
        filename={`Before · ${file}`}
        diff
        highlight={Object.fromEntries(
          removed.map((n) => [n, 'critical' as const])
        )}
        copyable={false}
      />
      <CodeBlock
        code={after.code}
        language={after.lang}
        filename={`After · ${file}`}
        diff
        highlight={Object.fromEntries(added.map((n) => [n, 'good' as const]))}
      />
    </div>
  );
}

/** An aside in the text. `warning` for things that can go wrong. */
export function Callout({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warning';
  children: ReactNode;
}) {
  const Icon = tone === 'warning' ? TriangleAlert : Info;
  return (
    <aside
      className={cn(
        'my-6 flex gap-3 rounded-card border px-5 py-4 [&_p]:my-0',
        tone === 'warning'
          ? 'border-warning/45 bg-warning/5'
          : 'border-info/45 bg-info/5'
      )}
    >
      <Icon
        size={18}
        aria-hidden
        className={cn(
          'mt-1 shrink-0',
          tone === 'warning' ? 'text-warning' : 'text-info'
        )}
      />
      <div className="min-w-0">{children}</div>
    </aside>
  );
}

/** Marks something the app doesn't do yet. */
export function ComingSoon() {
  return (
    <Badge
      tone="warning"
      variant="outline"
      size="sm"
      className="mx-1 align-middle"
    >
      Coming soon
    </Badge>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-chip border border-navy-500 bg-navy-900 px-1.5 py-0.5 font-mono text-code-sm text-cloud">
      {children}
    </kbd>
  );
}
