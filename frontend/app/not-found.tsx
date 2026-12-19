import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-gold">404</p>
        <h1 className="mt-3 font-display text-3xl">No card lives here yet</h1>
        <p className="mt-2 text-stone-400">This page may be unpublished, or the handle may have changed.</p>
        <Link href="/" className="btn-gold mt-6">Get your own Card</Link>
      </div>
    </main>
  );
}
