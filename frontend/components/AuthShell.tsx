import type { ReactNode } from 'react';
import Logo from './Logo';

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-[100svh] place-items-center px-6 py-12">
      <div className="relative w-full max-w-sm">
        <Logo />
        <h1 className="mt-8 text-4xl font-medium tracking-[-0.04em]">{title}</h1>
        <p className="mt-3 text-dim">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
