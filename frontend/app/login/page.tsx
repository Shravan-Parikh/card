'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import AuthShell from '@/components/AuthShell';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { afterSignIn, useNextQuery } from '@/lib/next';

export default function LoginPage() {
  const { login, user } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace(afterSignIn('/dashboard'));
  }, [user, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      router.push(afterSignIn('/dashboard'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  };

  const next = useNextQuery();
  const forgot = async () => {
    if (!email) return setError('Enter your email first');
    const r = await api.forgot(email).catch((e) => ({ message: e.message }));
    setInfo(r.message);
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to edit your page.">
      <form onSubmit={submit} className="space-y-4">
        <input className="input" type="email" placeholder="Email" aria-label="Email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" type="password" placeholder="Password" aria-label="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="text-sm text-bad">{error}</p>}
        {info && <p className="text-sm text-good">{info}</p>}
        <button className="btn-solid w-full" disabled={busy}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : 'Sign in'}
        </button>
        <div className="flex justify-between text-sm text-dim">
          <button type="button" onClick={forgot} className="hover:text-fg">
            Forgot password?
          </button>
          <Link href={`/signup${next}`} className="hover:text-fg">
            Create an account
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
