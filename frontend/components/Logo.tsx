import Link from 'next/link';

export default function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2">
      <span className="relative grid h-7 w-10 place-items-center rounded-md border border-gold/50 bg-ink-800 shadow-[0_0_20px_-6px_rgba(212,175,55,.6)]">
        <span className="h-2.5 w-3 rounded-[3px] bg-gradient-to-br from-gold-300 to-gold-600" />
      </span>
      <span className="font-display text-lg tracking-wide">
        Card<span className="text-gold">.</span>
      </span>
    </Link>
  );
}
