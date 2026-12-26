'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import AuthShell from '@/components/AuthShell';
import UsernameField from '@/components/UsernameField';
import { useAuth } from '@/lib/auth';
import { loadCard, toHandle } from '@/lib/card';
import { refreshPage } from '@/lib/api';
import { afterSignIn, useNextQuery } from '@/lib/next';
import { forget, keep, kept } from '@/lib/keep';

const FORM_KEY = 'supremo_signup';

export default function SignupPage() {
  const { register, user } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', slug: '' });
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace(afterSignIn());
  }, [user, router]);

  // Arriving from the card designer: start with the name they engraved.
  useEffect(() => {
    const typed = kept<{ name: string; email: string; slug: string; slugTouched: boolean }>(FORM_KEY);
    if (typed) {
      setSlugTouched(typed.slugTouched);
      setForm((f) => ({ ...f, name: typed.name, email: typed.email, slug: typed.slug }));
      return;
    }
    const name = loadCard()?.name.trim();
    if (name) setForm((f) => (f.name ? f : { ...f, name, slug: toHandle(name) }));
  }, []);

  // Keep what's been typed (never the password) in case they leave and come back.
  useEffect(() => {
    if (form.name || form.email) keep(FORM_KEY, { name: form.name, email: form.email, slug: form.slug, slugTouched });
  }, [form.name, form.email, form.slug, slugTouched]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const slug = form.slug.replace(/-$/, '');
      await register({ ...form, slug });
      refreshPage(slug); // it may have been tried, and remembered as empty, before it existed
      forget(FORM_KEY);
      router.push(afterSignIn());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-up failed');
    } finally {
      setBusy(false);
    }
  };

  const next = useNextQuery();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <AuthShell title="Make your page" subtitle="This is what your card opens.">
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="label">Full name</span>
          <input className="input" autoComplete="name" required value={form.name} onChange={(e) => {
              const name = e.target.value;
              // Suggest a username from the name until they choose their own.
              setForm({ ...form, name, slug: slugTouched ? form.slug : toHandle(name) });
            }} />
        </label>
        <UsernameField
          value={form.slug}
          onChange={(slug) => {
            setSlugTouched(true);
            setForm({ ...form, slug });
          }}
        />
        <label className="block">
          <span className="label">Email</span>
          <input className="input" type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
        </label>
        <label className="block">
          <span className="label">Password, 6 characters or more</span>
          <input className="input" type="password" autoComplete="new-password" required minLength={6} value={form.password} onChange={set('password')} />
        </label>
        {error && <p className="text-sm text-bad">{error}</p>}
        <button className="btn-solid w-full" disabled={busy}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : 'Create my page'}
        </button>
        <p className="text-center text-sm text-dim">
          Have an account?{' '}
          <Link href={`/login${next}`} className="text-fg">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
