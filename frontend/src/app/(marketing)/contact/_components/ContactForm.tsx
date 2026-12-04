'use client';

import { useRef, useState, type FormEvent } from 'react';
import { CircleCheck, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Select, Textarea } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { ApiError, fetchApi } from '@/lib/api';

/* Limits match POST /contact (docs/backend-designs.md §8). */
const LIMITS = { name: 100, email: 254, messageMin: 10, messageMax: 5000 };

const topics = [
  { value: 'sales', label: 'Sales' },
  { value: 'support', label: 'Support' },
  { value: 'security', label: 'Security report' },
  { value: 'other', label: 'Other' },
];

type Values = { name: string; email: string; topic: string; message: string };
type Errors = Partial<Record<keyof Values, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = 'Enter your name.';
  else if (v.name.trim().length > LIMITS.name)
    e.name = `Keep your name under ${LIMITS.name} characters.`;
  if (!v.email.trim()) e.email = 'Enter your email, so we can reply.';
  else if (!EMAIL.test(v.email.trim()) || v.email.length > LIMITS.email)
    e.email = 'Enter an email like name@company.com.';
  if (!v.topic) e.topic = 'Choose what your message is about.';
  const m = v.message.trim().length;
  if (m === 0) e.message = 'Write your message.';
  else if (m < LIMITS.messageMin)
    e.message = `Add a little more detail (at least ${LIMITS.messageMin} characters).`;
  else if (m > LIMITS.messageMax)
    e.message = `Keep it under ${LIMITS.messageMax} characters, or split it in two.`;
  return e;
}

function sendError(err: unknown) {
  if (err instanceof ApiError) {
    if (err.status === 429)
      return 'You’ve sent a few messages in a row. Wait a few minutes, then try again.';
    if (err.status === 422)
      return 'Some fields weren’t accepted. Check them and send again.';
    if (err.status === 404 || err.status === 405)
      return 'The contact form isn’t connected yet. Your message wasn’t sent.';
  }
  return 'Your message wasn’t sent: we couldn’t reach the server. Try again in a moment.';
}

const empty: Values = { name: '', email: '', topic: '', message: '' };

/**
 * Name, email, topic and message, checked here before sending to
 * POST /contact. Shows each field's problem under it, a banner if the
 * send fails (your text stays), and a confirmation when it's received.
 */
export function ContactForm() {
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [checked, setChecked] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [failure, setFailure] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);

  // After the first send, fields re-check as you type so errors clear when fixed.
  const set = (key: keyof Values) => (value: string) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (checked) setErrors(validate(next));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setChecked(true);
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0];
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setState('sending');
    setFailure(null);
    try {
      await fetchApi('/contact', {
        method: 'POST',
        silentAuth: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          topic: values.topic,
          message: values.message.trim(),
          website: honeypot.current?.value ?? '',
        }),
      });
      setState('sent');
    } catch (err) {
      setFailure(sendError(err));
      setState('idle');
    }
  };

  if (state === 'sent') {
    return (
      <div
        role="status"
        className="flex flex-col items-start gap-4 rounded-card border border-good/40 bg-good/5 p-6"
      >
        <CircleCheck size={28} aria-hidden className="text-good" />
        <h2 className="font-display text-headline-md font-bold text-cloud">
          Message received.
        </h2>
        <p className="font-mono text-body-md text-cloud-muted">
          Thanks, {values.name.trim().split(/\s+/)[0]}. We’ll reply to{' '}
          {values.email.trim()}.
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            setValues(empty);
            setErrors({});
            setChecked(false);
            setState('idle');
          }}
        >
          Send another message
        </Button>
      </div>
    );
  }

  const count = values.message.trim().length;

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      aria-label="Contact form"
      className="flex flex-col gap-5"
    >
      {failure && <ErrorBanner title="Message not sent" message={failure} />}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Input
          label="Name"
          name="name"
          autoComplete="name"
          value={values.name}
          onChange={(e) => set('name')(e.target.value)}
          error={errors.name}
          maxLength={LIMITS.name + 20}
        />
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(e) => set('email')(e.target.value)}
          error={errors.email}
        />
      </div>
      <Select
        label="Topic"
        name="topic"
        placeholder="Choose a topic"
        options={topics}
        value={values.topic}
        onChange={(e) => set('topic')(e.target.value)}
        error={errors.topic}
        hint={
          values.topic === 'security'
            ? 'Leave out working exploit details. We’ll reply with a safe way to share them.'
            : undefined
        }
      />
      <Textarea
        label="Message"
        name="message"
        rows={7}
        value={values.message}
        onChange={(e) => set('message')(e.target.value)}
        error={errors.message}
        hint={`${count} / ${LIMITS.messageMax} characters`}
      />
      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          Website
          <input
            ref={honeypot}
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button
          type="submit"
          loading={state === 'sending'}
          leadingIcon={<Send size={16} aria-hidden />}
        >
          {state === 'sending' ? 'Sending…' : 'Send message'}
        </Button>
        <p className="font-mono text-body-sm text-cloud-muted">
          All fields are required.
        </p>
      </div>
    </form>
  );
}
