import { Suspense } from 'react';
import { ReportView } from './_components/ReportView';

/** A finished scan's report. The id is the job id. */
export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense>
      <ReportView jobId={id} />
    </Suspense>
  );
}
