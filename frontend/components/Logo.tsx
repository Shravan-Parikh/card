import Link from 'next/link';
import { MARK_PATHS, MARK_STROKE, WORD_BOX, WORD_LETTERS, WORD_STROKE } from '@/lib/brand';

export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size * 0.6} height={size} viewBox="13.5 3 37 58" fill="none" stroke="currentColor" strokeWidth={MARK_STROKE} className={className} aria-hidden>
      {MARK_PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export function Wordmark({ height = 20, className }: { height?: number; className?: string }) {
  const { x, y, w, h } = WORD_BOX;
  return (
    <svg height={height} width={(height * w) / h} viewBox={`${x} ${y} ${w} ${h}`} fill="none" stroke="currentColor" strokeWidth={WORD_STROKE} className={className} role="img" aria-label="Supremo">
      {WORD_LETTERS.map((l) => (
        <path key={l.x} d={l.d} transform={`translate(${l.x})`} />
      ))}
    </svg>
  );
}

export default function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} aria-label="Supremo" className="flex items-center gap-2.5 text-fg">
      <Mark size={30} />
      {/* Nudged down so the x-height, not the descender, centres on the mark. */}
      <Wordmark height={23} className="translate-y-[3px]" />
    </Link>
  );
}
