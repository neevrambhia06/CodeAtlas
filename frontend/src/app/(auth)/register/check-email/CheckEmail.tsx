'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ApiError, fetchApi } from '@/lib/api';
import { VERIFY_SENT_AT_KEY } from '@/lib/auth';
import { cn, focusRing } from '@/lib/cn';

const COOLDOWN_SECONDS = 60;

function readSentAt(): number {
  if (typeof window === 'undefined') return 0;
  return Number(sessionStorage.getItem(VERIFY_SENT_AT_KEY)) || 0;
}

type Status = { tone: 'good' | 'critical'; message: string } | null;

/**
 * After sign-up: tells people where the link went and lets them resend it,
 * at most once a minute. The cooldown survives a reload (sessionStorage);
 * the server applies its own hourly limit on top.
 */
export function CheckEmail() {
  const email = useSearchParams().get('email');
  const [sentAt, setSentAt] = useState(readSentAt);
  const [now, setNow] = useState(() => Date.now());
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  const remaining = Math.max(
    0,
    COOLDOWN_SECONDS - Math.floor((now - sentAt) / 1000)
  );

  useEffect(() => {
    if (remaining === 0) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [remaining]);

  const resend = async () => {
    setSending(true);
    setStatus(null);
    try {
      await fetchApi('/auth/email/resend', { method: 'POST' });
      const at = Date.now();
      sessionStorage.setItem(VERIFY_SENT_AT_KEY, String(at));
      setSentAt(at);
      setNow(at);
      setStatus({
        tone: 'good',
        message:
          'Sent again. It can take a minute to arrive, so check your spam folder too.',
      });
    } catch (err) {
      const rateLimited = err instanceof ApiError && err.status === 429;
      setStatus({
        tone: 'critical',
        message: rateLimited
          ? 'You’ve resent the link a few times already. Try again in an hour.'
          : 'Couldn’t resend the email. Try again in a moment.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-8 rounded-card border border-navy-500 bg-navy-700 px-6 py-10 text-center shadow-card sm:px-10">
      <span className="flex size-16 items-center justify-center rounded-full border border-navy-500 bg-navy-900">
        <Mail size={26} aria-hidden className="text-lime" />
      </span>

      <div>
        <h1 className="font-display text-headline-lg font-bold text-cloud md:text-display-md">
          Check your email
        </h1>
        <p className="mt-3 font-mono text-body-md text-cloud-muted">
          We sent a confirmation link to
          <span className="my-1 block text-cloud [overflow-wrap:anywhere]">
            {email || 'your email address'}
          </span>
          Open it to finish setting up your account.
        </p>
      </div>

      <div className="flex flex-col items-center gap-4">
        <Button
          variant="link"
          size="lg"
          arrow={false}
          onClick={resend}
          loading={sending}
          disabled={remaining > 0}
        >
          {remaining > 0 ? `Resend email in ${remaining}s` : 'Resend email'}
        </Button>
        <p
          role="status"
          className={cn(
            'min-h-5 max-w-[40ch] font-mono text-body-sm',
            status?.tone === 'critical' ? 'text-critical' : 'text-good'
          )}
        >
          {status?.message}
        </p>
        <Link
          href="/login"
          className={cn(
            'inline-flex min-h-11 items-center rounded-sm font-mono text-body-sm text-cloud-muted underline-offset-4 ui-hover:text-cloud ui-hover:underline',
            focusRing
          )}
        >
          Back to log in
        </Link>
      </div>
    </div>
  );
}
