import type { ReactNode } from 'react';
import Logo from './Logo';

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden px-6 py-12">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-gold/10 blur-[120px]" />
      <div className="relative w-full max-w-sm">
        <Logo />
        <h1 className="mt-8 font-display text-3xl">{title}</h1>
        <p className="mt-2 text-sm text-stone-400">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
