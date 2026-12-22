'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import Logo from './Logo';

export function SiteHeader() {
  const { user } = useAuth();
  return (
    <header className="relative z-10 mx-auto flex h-20 w-full max-w-[1400px] items-center justify-between px-5 sm:px-10">
      <Logo />
      <nav className="flex items-center text-[15px]">
        <Link href="/about" className="flex min-h-[44px] items-center px-3 text-dim hover:text-fg sm:px-4">
          About
        </Link>
        <Link href={user ? '/dashboard' : '/login'} className="flex min-h-[44px] items-center pl-3 text-dim hover:text-fg sm:pl-4">
          {user ? 'My page' : 'Sign in'}
        </Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  const { user } = useAuth();
  return (
    <footer className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-8 text-sm text-dim sm:px-10">
      <span>© {new Date().getFullYear()} Supremo</span>
      <nav className="flex gap-6">
        <Link href="/design" className="py-2 hover:text-fg">Design a card</Link>
        <Link href="/about" className="py-2 hover:text-fg">About</Link>
        <Link href={user ? '/dashboard' : '/login'} className="py-2 hover:text-fg">{user ? 'My page' : 'Sign in'}</Link>
      </nav>
    </footer>
  );
}
