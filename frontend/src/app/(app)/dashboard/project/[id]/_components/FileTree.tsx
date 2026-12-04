'use client';

import { useMemo } from 'react';
import { ChevronRight, FileCode2, Folder } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { cn, focusRing } from '@/lib/cn';

type TreeNode = {
  name: string;
  path: string;
  children: Map<string, TreeNode>;
  isFile: boolean;
  flags: number;
};

function buildTree(files: string[], flagged: Map<string, number>): TreeNode {
  const root: TreeNode = {
    name: '',
    path: '',
    children: new Map(),
    isFile: false,
    flags: 0,
  };
  for (const file of files) {
    const parts = file.split('/');
    let node = root;
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join('/');
      let child = node.children.get(part);
      if (!child) {
        child = {
          name: part,
          path,
          children: new Map(),
          isFile: i === parts.length - 1,
          flags: 0,
        };
        node.children.set(part, child);
      }
      node = child;
    });
  }
  // Roll flag counts up so folders show where the problems are.
  const tally = (node: TreeNode): number => {
    node.flags = node.isFile
      ? (flagged.get(node.path) ?? 0)
      : [...node.children.values()].reduce((n, c) => n + tally(c), 0);
    return node.flags;
  };
  tally(root);
  return root;
}

const sortNodes = (a: TreeNode, b: TreeNode) =>
  Number(a.isFile) - Number(b.isFile) || a.name.localeCompare(b.name);

type FileTreeProps = {
  files: string[];
  flagged: Map<string, number>;
  selected: string | null;
  onSelect: (path: string | null) => void;
};

/**
 * Every file the scan read. Red dots mark files that findings point at;
 * folders holding them start open. Choosing a file filters the findings.
 */
export function FileTree({
  files,
  flagged,
  selected,
  onSelect,
}: FileTreeProps) {
  const tree = useMemo(() => buildTree(files, flagged), [files, flagged]);
  const flaggedCount = [...flagged.keys()].filter((p) =>
    files.includes(p)
  ).length;

  return (
    <nav aria-label="Files in this scan" className="flex min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-navy-500 px-5 py-4">
        <h2 className="font-display text-headline-sm font-bold text-cloud">
          File tree
        </h2>
        {flaggedCount > 0 && (
          <Badge tone="critical" size="sm" dot>
            {flaggedCount} flagged
          </Badge>
        )}
      </div>
      {files.length === 0 ? (
        <p className="px-5 py-4 font-mono text-body-sm text-cloud-muted">
          This scan didn’t record its file list.
        </p>
      ) : (
        <ul
          role="list"
          className="min-h-0 overflow-y-auto px-3 py-3 font-mono text-code-sm"
        >
          {[...tree.children.values()].sort(sortNodes).map((node) => (
            <TreeItem
              key={node.path}
              node={node}
              depth={0}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </nav>
  );
}

function TreeItem({
  node,
  depth,
  selected,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  selected: string | null;
  onSelect: (path: string | null) => void;
}) {
  const indent = { paddingLeft: `${depth * 14 + 8}px` };

  if (node.isFile) {
    const isSelected = selected === node.path;
    return (
      <li>
        <button
          type="button"
          onClick={() => onSelect(isSelected ? null : node.path)}
          aria-pressed={isSelected}
          title={node.path}
          style={indent}
          className={cn(
            'flex w-full items-center gap-2 min-h-11 rounded-chip py-1.5 pr-2 lg:min-h-8 text-left transition-colors duration-100 ease-out',
            isSelected
              ? 'bg-navy-600 text-cloud'
              : node.flags
                ? 'text-cloud ui-hover:bg-navy-600/60'
                : 'text-cloud-muted ui-hover:bg-navy-600/60 ui-hover:text-cloud',
            focusRing
          )}
        >
          <FileCode2 size={14} aria-hidden className="shrink-0 opacity-70" />
          <span className="min-w-0 flex-1 truncate">{node.name}</span>
          {node.flags > 0 && (
            <>
              <span
                aria-hidden
                className="size-2 shrink-0 rounded-full bg-critical"
              />
              <span className="sr-only">
                ({node.flags} {node.flags === 1 ? 'finding' : 'findings'})
              </span>
            </>
          )}
        </button>
      </li>
    );
  }

  return (
    <li>
      <details
        open={
          depth === 0
            ? node.flags > 0 || node.children.size < 12
            : node.flags > 0
        }
        className="group/folder"
      >
        <summary
          style={indent}
          className={cn(
            'flex cursor-pointer list-none items-center gap-2 min-h-11 rounded-chip py-1.5 pr-2 lg:min-h-8 text-cloud-muted ui-hover:bg-navy-600/60 ui-hover:text-cloud [&::-webkit-details-marker]:hidden',
            focusRing
          )}
        >
          <ChevronRight
            size={12}
            aria-hidden
            className="shrink-0 transition-transform duration-100 [details[open]>summary>&]:rotate-90 motion-reduce:transition-none"
          />
          <Folder size={14} aria-hidden className="shrink-0 opacity-70" />
          <span className="min-w-0 flex-1 truncate">{node.name}/</span>
          {node.flags > 0 && (
            <span className="shrink-0 text-critical tabular-nums">
              {node.flags}
            </span>
          )}
        </summary>
        <ul role="list">
          {[...node.children.values()].sort(sortNodes).map((child) => (
            <TreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
        </ul>
      </details>
    </li>
  );
}
