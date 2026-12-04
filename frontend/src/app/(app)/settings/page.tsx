'use client';

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ApiError, fetchApi } from '@/lib/api';
import { cn, focusRing } from '@/lib/cn';

type Me = {
  name?: string;
  email?: string;
  role?: string;
  auth_provider?: string;
};
type SetupData = {
  secret: string;
  provisioning_uri: string;
  recovery_codes: string[];
};

const providerLabel: Record<string, string> = {
  email: 'Email and password',
  github: 'GitHub',
  google: 'Google',
};

const sections = [
  { id: 'profile', label: 'Profile' },
  { id: 'two-factor', label: 'Two-factor authentication' },
  { id: 'delete', label: 'Delete account' },
];

async function errorText(err: unknown, fallback: string) {
  if (err instanceof ApiError && err.detail) return err.detail;
  return fallback;
}

/**
 * Account settings: only what the backend supports today (profile from
 * /users/me, 2FA via /auth/mfa/*, DELETE /users/me). Team, notifications,
 * API keys and billing arrive with organizations (docs/organizations-plan.md).
 */
export default function SettingsPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [meError, setMeError] = useState(false);

  const loadMe = useCallback(async () => {
    setMeError(false);
    try {
      setMe(await (await fetchApi('/users/me')).json());
    } catch {
      setMeError(true);
    }
  }, []);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  return (
    <div className="container-page grid grid-cols-1 gap-8 pt-8 pb-20 sm:pt-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12">
      <div className="lg:col-span-2">
        <h1 className="font-display text-display-md font-bold text-cloud">
          Settings
        </h1>
        <p className="mt-2 font-mono text-body-md text-cloud-muted">
          Your account, sign-in security and data.
        </p>
      </div>

      <nav aria-label="Settings sections" className="hidden lg:block">
        <ul className="sticky top-24 flex flex-col gap-1">
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className={cn(
                  'flex min-h-11 items-center rounded-input px-3 font-mono text-body-md text-cloud-muted',
                  'transition-colors duration-100 ease-out ui-hover:bg-navy-700 ui-hover:text-cloud',
                  focusRing
                )}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex min-w-0 flex-col gap-6">
        <Section
          id="profile"
          title="Profile"
          description="How you appear in CodeAtlas and how you sign in."
        >
          {meError ? (
            <ErrorBanner
              title="Profile didn’t load"
              message="Check your connection and try again."
              onRetry={loadMe}
            />
          ) : (
            <dl
              className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2"
              aria-busy={!me}
            >
              <Field label="Name" value={me ? me.name || 'Not set' : null} />
              <Field label="Email" value={me ? me.email || 'Not set' : null} />
              <Field
                label="Sign-in method"
                value={
                  me
                    ? (providerLabel[me.auth_provider ?? 'email'] ??
                      me.auth_provider)
                    : null
                }
              />
              <Field label="Role" value={me ? me.role || 'Developer' : null} />
            </dl>
          )}
        </Section>

        <TwoFactor />

        <DeleteAccount />
      </div>
    </div>
  );
}

function Section({
  id,
  title,
  description,
  children,
  tone,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
  tone?: 'danger';
}) {
  return (
    <Card
      as="section"
      id={id}
      aria-labelledby={`${id}-title`}
      padding="lg"
      className={cn('scroll-mt-24', tone === 'danger' && 'border-critical/40')}
    >
      <h2
        id={`${id}-title`}
        className="font-display text-headline-md font-bold text-cloud"
      >
        {title}
      </h2>
      <p className="mt-1 mb-6 font-mono text-body-sm text-cloud-muted">
        {description}
      </p>
      {children}
    </Card>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="font-lcd text-label-sm text-cloud-muted">{label}</dt>
      <dd className="mt-1.5 break-words font-mono text-body-md text-cloud">
        {value ?? (
          <span className="inline-block h-4 w-40 max-w-full animate-pulse rounded-input bg-navy-600 motion-reduce:animate-none" />
        )}
      </dd>
    </div>
  );
}

function TwoFactor() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [statusError, setStatusError] = useState(false);
  const [setup, setSetup] = useState<SetupData | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [disableOpen, setDisableOpen] = useState(false);

  const loadStatus = useCallback(async () => {
    setStatusError(false);
    try {
      const data = await (await fetchApi('/auth/mfa/status')).json();
      setEnabled(Boolean(data?.mfa_enabled));
    } catch {
      setStatusError(true);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const start = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      setSetup(
        await (await fetchApi('/auth/mfa/setup', { method: 'POST' })).json()
      );
    } catch (err) {
      setError(await errorText(err, 'Couldn’t start setup. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (!setup || !/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await fetchApi('/auth/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });
      setRecovery(setup.recovery_codes ?? []);
      setSetup(null);
      setCode('');
      setEnabled(true);
      setNotice('Two-factor authentication is on.');
    } catch (err) {
      setError(
        await errorText(
          err,
          'That code didn’t work. Codes change every 30 seconds; try the current one.'
        )
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section
      id="two-factor"
      title="Two-factor authentication"
      description="Ask for a code from an authenticator app when you sign in with your password."
    >
      {statusError ? (
        <ErrorBanner
          title="Couldn’t check two-factor status"
          message="Check your connection and try again."
          onRetry={loadStatus}
        />
      ) : enabled === null ? (
        <div
          className="h-11 w-56 animate-pulse rounded-full bg-navy-600 motion-reduce:animate-none"
          aria-busy="true"
        >
          <span className="sr-only">Checking two-factor status…</span>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            {enabled ? (
              <Badge tone="good" icon={<ShieldCheck size={14} aria-hidden />}>
                On
              </Badge>
            ) : (
              <Badge icon={<ShieldOff size={14} aria-hidden />}>Off</Badge>
            )}
            {enabled && (
              <Button variant="secondary" onClick={() => setDisableOpen(true)}>
                Turn off
              </Button>
            )}
            {!enabled && !setup && (
              <Button onClick={start} loading={busy}>
                Set up two-factor
              </Button>
            )}
          </div>

          {setup && (
            <form
              onSubmit={verify}
              className="flex flex-col gap-5 rounded-input border border-navy-500 bg-navy-800 p-5"
            >
              <div>
                <p className="font-mono text-body-md text-cloud">
                  1. Add this key to your authenticator app (1Password, Authy,
                  Google Authenticator).
                </p>
                <CopyField
                  label="Setup key"
                  value={setup.secret}
                  className="mt-3"
                />
                <details className="mt-3">
                  <summary
                    className={cn(
                      'inline-flex min-h-11 cursor-pointer items-center rounded-input font-mono text-body-sm text-cloud-muted ui-hover:text-cloud',
                      focusRing
                    )}
                  >
                    Show the setup link instead
                  </summary>
                  <p className="mt-2 break-all rounded-input bg-navy-900 p-3 font-mono text-code-sm text-cloud-muted">
                    {setup.provisioning_uri}
                  </p>
                </details>
              </div>
              <Input
                label="2. Enter the 6-digit code it shows"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                error={error || undefined}
                className="max-w-xs"
              />
              <div className="flex flex-wrap gap-3">
                <Button type="submit" loading={busy}>
                  Turn on
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSetup(null);
                    setCode('');
                    setError('');
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}

          {!setup && error && (
            <p role="alert" className="font-mono text-body-sm text-critical">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="font-mono text-body-sm text-good">
              {notice}
            </p>
          )}
        </div>
      )}

      <Modal
        open={recovery !== null}
        onClose={() => setRecovery(null)}
        title="Save your recovery codes"
        description="Each code signs you in once if you lose your authenticator. They won’t be shown again."
        footer={
          <Button onClick={() => setRecovery(null)}>I’ve saved them</Button>
        }
      >
        {recovery && <RecoveryCodes codes={recovery} />}
      </Modal>

      <DisableTwoFactor
        open={disableOpen}
        onClose={() => setDisableOpen(false)}
        onDone={() => {
          setDisableOpen(false);
          setEnabled(false);
          setNotice('Two-factor authentication is off.');
        }}
      />
    </Section>
  );
}

function CopyField({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={cn('flex items-stretch gap-2', className)}>
      <code
        aria-label={label}
        className="flex min-h-11 min-w-0 flex-1 items-center break-all rounded-input bg-navy-900 px-3 font-mono text-code-md text-cloud select-all"
      >
        {value}
      </code>
      <Button
        variant="secondary"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        leadingIcon={
          copied ? (
            <Check size={16} aria-hidden />
          ) : (
            <Copy size={16} aria-hidden />
          )
        }
      >
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </div>
  );
}

function RecoveryCodes({ codes }: { codes: string[] }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-2 gap-2 rounded-input bg-navy-900 p-4 font-mono text-code-md text-cloud">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <Button
        variant="secondary"
        className="self-start"
        onClick={async () => {
          await navigator.clipboard.writeText(codes.join('\n'));
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        leadingIcon={
          copied ? (
            <Check size={16} aria-hidden />
          ) : (
            <Copy size={16} aria-hidden />
          )
        }
      >
        {copied ? 'Copied' : 'Copy all'}
      </Button>
    </div>
  );
}

function DisableTwoFactor({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    setPassword('');
    setCode('');
    setError('');
    onClose();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || !code.trim()) {
      setError('Enter your password and a current code.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await fetchApi('/auth/mfa/disable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, code: code.trim() }),
      });
      setPassword('');
      setCode('');
      onDone();
    } catch (err) {
      setError(
        await errorText(
          err,
          'Couldn’t turn it off. Check your password and code.'
        )
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      busy={busy}
      title="Turn off two-factor?"
      description="Signing in will only need your password. Confirm with your password and a current code."
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Input
          label="Code from your authenticator, or a recovery code"
          autoComplete="one-time-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          error={error || undefined}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={close} disabled={busy}>
            Keep it on
          </Button>
          <Button type="submit" variant="secondary" loading={busy}>
            Turn off
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteAccount() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    setOpen(false);
    setConfirm('');
    setError('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (confirm !== 'DELETE') {
      setError('Type DELETE in capitals to confirm.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await fetchApi('/users/me', { method: 'DELETE' });
      router.push('/register?deleted=true');
    } catch (err) {
      setError(
        await errorText(err, 'Couldn’t delete your account. Try again.')
      );
      setBusy(false);
    }
  };

  return (
    <Section
      id="delete"
      tone="danger"
      title="Delete account"
      description="Permanently deletes your account, projects and reports. This can’t be undone."
    >
      <Button
        variant="secondary"
        className="border-critical/60 ui-hover:border-critical ui-hover:bg-critical-tint"
        leadingIcon={<Trash2 size={16} aria-hidden className="text-critical" />}
        onClick={() => setOpen(true)}
      >
        Delete account
      </Button>
      <Modal
        open={open}
        onClose={close}
        busy={busy}
        title="Delete your account?"
        description="Your projects, reports and sign-in are removed for good."
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Input
            label="Type DELETE to confirm"
            autoComplete="off"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={error || undefined}
          />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={close} disabled={busy}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="secondary"
              loading={busy}
              className="border-critical/60 ui-hover:border-critical ui-hover:bg-critical-tint"
            >
              Delete account
            </Button>
          </div>
        </form>
      </Modal>
    </Section>
  );
}
