'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import CardFace from '@/components/CardFace';
import { STATUS, cards, day } from '@/components/orders/bits';
import { SiteHeader } from '@/components/Site';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { readCard } from '@/lib/card';
import type { Order } from '@/lib/types';

export default function OrdersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (loading) return;
    if (!user) return router.replace('/login?next=/orders');
    api.orders().then((r) => setOrders(r.orders), (e) => setError(e.message));
  }, [user, loading, router]);

  return (
    <div data-tone="silver" className="min-h-[100svh]">
      <SiteHeader />
      <main className="mx-auto max-w-[900px] px-5 pb-28 pt-4 sm:px-10">
        <h1 className="text-4xl font-medium tracking-[-0.04em] sm:text-5xl">Your orders</h1>
        {error && <p className="mt-8 text-bad">{error}</p>}
        {!orders && !error && <Loader2 className="mt-12 animate-spin text-dim" />}
        {orders?.length === 0 && (
          <div className="mt-8">
            <p className="text-dim">No cards ordered yet.</p>
            <Link href="/design" className="btn-solid mt-6 px-6">
              Design a card
            </Link>
          </div>
        )}
        <ul className="mt-8 divide-y divide-fg/10 border-y border-fg/10 empty:hidden">
          {orders?.map((o) => (
            <li key={o.number}>
              <Link href={`/orders/${o.number}`} className="grid grid-cols-[7.5rem_1fr] items-center gap-5 py-5 sm:grid-cols-[11rem_1fr]">
                <CardFace design={readCard(o.design)!} px={440} />
                <span className="min-w-0">
                  <span className="block text-lg font-medium">{STATUS[o.status].label}</span>
                  <span className="mt-1 block text-sm text-dim">
                    {cards(o.quantity)}, {day(o.createdAt)}
                  </span>
                  <span className="mt-1 block text-sm text-dim">{o.number}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
