import { Card } from '@/components/ui/Card';
import { ScoreRing } from '@/components/ui/ScoreRing';
import type { Report } from '@/lib/report';

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

function securityLine(report: Report) {
  const list = report.groups.security;
  if (list.length === 0) return 'No security flaws found.';
  const critical = list.filter((f) => f.severity === 'CRITICAL').length;
  const high = list.filter((f) => f.severity === 'HIGH').length;
  const parts = [
    critical && `${critical} critical`,
    high && `${high} high-risk`,
  ].filter(Boolean);
  return parts.length
    ? `${parts.join(', ')} ${list.length === 1 ? 'flaw' : 'flaws'}.`
    : `${plural(list.length, 'flaw', 'flaws')}, none high-risk.`;
}

function overallLine(report: Report) {
  const urgent = report.flaws.filter(
    (f) => f.severity === 'CRITICAL' || f.severity === 'HIGH'
  ).length;
  if (report.flaws.length === 0) return 'Nothing flagged in this scan.';
  return `${plural(report.flaws.length, 'finding', 'findings')}, ${urgent ? `${urgent} critical or high` : 'none critical or high'}.`;
}

/**
 * Overall health (largest, the one lime ring) plus security, completeness
 * and maintainability. The backend doesn't compute scores yet, so each ring
 * shows its "no score" state and the line under it carries real counts.
 */
export function ScoreCards({ report }: { report: Report }) {
  const { scores, groups } = report;
  const unscored = Object.values(scores).every((s) => s === null);
  // The AI step didn't run: empty lists mean "not checked", never "all clear".
  const nc = Boolean(report.reasoningUnavailable);

  const small = [
    {
      id: 'security',
      label: 'Security',
      value: scores.security,
      line: nc ? 'Not checked: the AI step didn’t run.' : securityLine(report),
    },
    {
      id: 'completeness',
      label: 'Completeness',
      value: scores.completeness,
      line: nc
        ? 'Not checked: the AI step didn’t run.'
        : groups.missing.length
          ? `${plural(groups.missing.length, 'flow', 'flows')} with no evidence of expected handling.`
          : 'Every flow checked showed the handling we looked for.',
    },
    {
      id: 'maintainability',
      label: 'Maintainability',
      value: scores.maintainability,
      line: nc
        ? 'Not checked: the AI step didn’t run.'
        : groups.hygiene.length
          ? `${plural(groups.hygiene.length, 'hygiene note', 'hygiene notes')}.`
          : 'No hygiene notes.',
    },
  ] as const;

  return (
    <section
      aria-label="Scores"
      className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-[1.7fr_1fr_1fr_1fr]"
    >
      <Card
        padding="md"
        className="flex items-center gap-5 sm:col-span-3 sm:gap-6 lg:col-span-1"
      >
        <ScoreRing
          value={scores.overall}
          size="md"
          highlight
          label="Overall health"
          caption={false}
          className="shrink-0"
        />
        <div className="min-w-0">
          <h2 className="font-lcd text-label-lg text-cloud">Overall health</h2>
          <p className="mt-2 font-mono text-body-sm text-cloud-muted">
            {nc
              ? 'Nothing was checked for flaws in this scan.'
              : overallLine(report)}
          </p>
          {unscored && (
            <p className="mt-2 font-mono text-body-sm text-cloud-muted">
              Scores aren’t calculated yet.
            </p>
          )}
        </div>
      </Card>
      {small.map((card) => (
        <Card key={card.id} padding="md" className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <h2 className="pt-1 font-lcd text-label-md text-cloud">
              {card.label}
            </h2>
            <ScoreRing
              value={card.value}
              size="sm"
              label={card.label}
              caption={false}
              animate={false}
            />
          </div>
          <p className="font-mono text-body-sm text-cloud-muted">{card.line}</p>
        </Card>
      ))}
    </section>
  );
}
