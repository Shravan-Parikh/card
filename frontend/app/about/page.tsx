import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Mark } from '@/components/Logo';
import { SiteFooter, SiteHeader } from '@/components/Site';

export const metadata: Metadata = { title: 'About Supremo' };

const PARTS = [
  ['The card', 'Metal, in the colour and design you choose, with your name on it. A chip inside holds one link: yours.'],
  ['The page', 'What that link opens. Your number, links, photos and work, laid out the way you want.'],
  ['The mark', 'Two lines that trade places. One is you, the other is whoever you just met.'],
];

export default function About() {
  return (
    <div data-tone="black" className="flex min-h-[100svh] flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-5 sm:px-10">
        <div className="grid items-end gap-12 py-16 sm:py-24 lg:grid-cols-[1fr_auto]">
          <h1 className="max-w-[15ch] text-[clamp(2.75rem,7vw,6.25rem)] font-medium leading-[0.97] tracking-[-0.05em]">
            The last business card you’ll need.
          </h1>
          <Mark size={240} className="hidden lg:block" />
        </div>
        <p className="max-w-[46ch] text-xl leading-relaxed text-dim">
          Paper cards go out of date and end up in a drawer. Supremo is one card you keep. You tap it, they have you, and
          when something changes you edit your page.
        </p>
        <dl className="mt-24 border-t border-fg/15">
          {PARTS.map(([title, body]) => (
            <div key={title} className="grid gap-2 border-b border-fg/15 py-8 sm:grid-cols-[1fr_2fr]">
              <dt className="text-2xl font-medium tracking-[-0.03em]">{title}</dt>
              <dd className="max-w-[48ch] text-lg leading-relaxed text-dim">{body}</dd>
            </div>
          ))}
        </dl>
        <Link href="/design" className="btn-solid my-20 h-[52px] px-7 text-base">
          Design your card <ArrowRight size={18} />
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
