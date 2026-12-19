'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Loader2, X } from 'lucide-react';
import AuthShell from '@/components/AuthShell';
import { api, SITE_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/^(adv|dr|mr|ms|mrs)\.?\s+/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);

export default function SignupPage() {
  const { register, user } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', slug: '' });
  const [slugTouched, setSlugTouched] = useState(false);
  const [check, setCheck] = useState<{ available: boolean; reason: string | null } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace('/dashboard');
  }, [user, router]);

  // Suggest a handle from the name until the user edits it.
  useEffect(() => {
    if (!slugTouched) setForm((f) => ({ ...f, slug: toSlug(f.name) }));
  }, [form.name, slugTouched]);

  // Debounced availability check.
  useEffect(() => {
    setCheck(null);
    if (form.slug.length < 3) return;
    const t = setTimeout(() => {
      api.slugAvailable(form.slug).then(setCheck).catch(() => setCheck(null));
    }, 350);
    return () => clearTimeout(t);
  }, [form.slug]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(form);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-up failed');
    } finally {
      setBusy(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <AuthShell title="Make your page" subtitle="Two minutes now. Every introduction after is one tap.">
      <form onSubmit={submit} className="space-y-4">
        <input className="input" placeholder="Full name" required value={form.name} onChange={set('name')} />
        <div>
          <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.04] pl-3.5 text-sm focus-within:border-gold/60">
            <span className="shrink-0 text-stone-500">{SITE_URL.replace(/^https?:\/\//, '')}/</span>
            <input
              className="w-full bg-transparent py-2.5 pr-2 outline-none"
              placeholder="your-name"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm({ ...form, slug: e.target.value.toLowerCase() });
              }}
            />
            <span className="pr-3">
              {check?.available === true && <Check size={15} className="text-emerald-400" />}
              {check?.available === false && <X size={15} className="text-red-400" />}
            </span>
          </div>
          {check?.available === false && <p className="mt-1 text-xs text-red-400">{check.reason}</p>}
        </div>
        <input className="input" type="email" placeholder="Email" required value={form.email} onChange={set('email')} />
        <input className="input" type="password" placeholder="Password (6+ characters)" required minLength={6} value={form.password} onChange={set('password')} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button className="btn-gold w-full" disabled={busy || check?.available === false}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : 'Create my page'}
        </button>
        <p className="text-center text-xs text-stone-500">
          Have an account?{' '}
          <Link href="/login" className="text-gold">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
