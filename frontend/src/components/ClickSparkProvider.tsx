'use client';

import ClickSpark from '@/components/ClickSpark';

export default function ClickSparkProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ClickSpark colorVar="--color-cloud-muted">{children}</ClickSpark>;
}
