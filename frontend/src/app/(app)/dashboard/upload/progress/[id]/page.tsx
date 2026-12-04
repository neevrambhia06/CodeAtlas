import { redirect } from 'next/navigation';

/** Old progress URL. Scans now live at /scans/[id]; keep old links working. */
export default async function LegacyUploadProgress({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/scans/${encodeURIComponent(id)}`);
}
