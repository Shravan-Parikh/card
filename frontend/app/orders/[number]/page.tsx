'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import CardFace from '@/components/CardFace';
import { Rows, STATUS, cards, day, rupees, shortLink } from '@/components/orders/bits';
import { SiteHeader } from '@/components/Site';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { readCard } from '@/lib/card';
import type { Order, OrderTerms } from '@/lib/types';

export default function OrderDetail() {
  const { number } = useParams<{ number: string }>();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [terms, setTerms] = useState<OrderTerms | null>(null);
  const [fresh, setFresh] = useState(false);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setFresh(window.location.search.includes('new=1'));
    api.orderTerms().then(setTerms, () => {});
  }, []);
  useEffect(() => {
    if (loading) return;
    if (!user) return router.replace('/login?next=/orders');
    api.order(number).then((r) => setOrder(r.order), (e) => setError(e.message));
  }, [user, loading, number, router]);

  const act = async (job: () => Promise<void>) => {
    setBusy(true);
    setError('');
    await job().catch((e) => setError(e.message));
    setBusy(false);
  };

  const design = order && readCard(order.design);
  const waiting = order?.status === 'awaiting_payment';
  return (
    <div data-tone="silver" className="min-h-[100svh]">
      <SiteHeader />
      <main className="mx-auto max-w-[900px] px-5 pb-28 pt-4 sm:px-10">
        {!order && (error ? <p className="text-bad">{error}</p> : <Loader2 className="mt-12 animate-spin text-dim" />)}
        {order && design && (
          <>
            <h1 className="text-4xl font-medium tracking-[-0.04em] sm:text-5xl">{fresh && waiting ? 'We have your order' : STATUS[order.status].label}</h1>
            <p className="mt-4 max-w-[46ch] text-lg text-dim">
              {waiting && terms && !terms.payOnline
                ? `We’ll contact you on ${order.delivery.phone} about payment. Your card goes to print once that’s done.`
                : STATUS[order.status].next}
            </p>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              <CardFace design={design} side="front" url={order.url} px={900} />
              <CardFace design={design} side="back" url={order.url} px={900} />
            </div>
            <div className="mt-10">
              <Rows
                rows={[
                  ['Order', `${order.number}, ${day(order.createdAt)}`],
                  ['Quantity', cards(order.quantity)],
                  ...(order.amount ? [['Total', rupees(order.amount)] as [string, string]] : []),
                  ['A tap opens', shortLink(order.url)],
                  ...(order.tracking ? [['Tracking', order.tracking] as [string, string]] : []),
                  ['Goes to', [order.delivery.name, order.delivery.line1, order.delivery.line2, `${order.delivery.city} ${order.delivery.pin}`, order.delivery.state, order.delivery.country].filter(Boolean).join(', ')],
                ]}
              />
            </div>
            {error && <p role="alert" className="mt-6 text-sm text-bad">{error}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              {waiting && terms?.payOnline && (
                <button
                  disabled={busy}
                  onClick={() =>
                    act(async () => {
                      const { payment } = await api.payOrder(order.number);
                      if (payment) window.location.href = payment.url;
                    })
                  }
                  className="btn-solid px-6"
                >
                  Pay {order.amount ? rupees(order.amount) : 'now'}
                </button>
              )}
              <Link href="/dashboard" className={waiting && terms?.payOnline ? 'btn-line px-6' : 'btn-solid px-6'}>
                Edit your page
              </Link>
              {waiting &&
                (sure ? (
                  <button disabled={busy} onClick={() => act(async () => setOrder((await api.cancelOrder(order.number)).order))} className="btn px-5 text-bad">
                    Yes, cancel it
                  </button>
                ) : (
                  <button onClick={() => setSure(true)} className="btn px-5 text-dim hover:text-fg">
                    Cancel order
                  </button>
                ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
