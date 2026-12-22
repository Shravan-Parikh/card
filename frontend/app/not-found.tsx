import Link from 'next/link';
import { Mark } from '@/components/Logo';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <Mark size={72} className="mx-auto" />
        <h1 className="mt-8 text-4xl font-medium tracking-[-0.04em]">There’s no page here</h1>
        <p className="mt-2 text-dim">It may be hidden, or its link may have changed.</p>
        <Link href="/" className="btn-solid mt-6">Go to Supremo</Link>
      </div>
    </main>
  );
}
