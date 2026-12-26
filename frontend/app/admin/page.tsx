'use client';

import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, Copy, Download, Loader2 } from 'lucide-react';
import CardFace from '@/components/CardFace';
import { Rows, STATUS, cards, day, rupees } from '@/components/orders/bits';
import { SiteHeader } from '@/components/Site';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { FINISHES, INKS, inkOf, readCard } from '@/lib/card';
import { printSvg, saveFile } from '@/lib/card/print';
import type { Order, OrderStatus } from '@/lib/types';

const TABS: [OrderStatus | 'all', string][] = [['awaiting_payment', 'To be paid'], ['paid', 'To print'], ['printing', 'Printing'], ['shipped', 'Shipped'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled'], ['all', 'All']];
/** The usual next step from each status. */
const NEXT: Partial<Record<OrderStatus, [OrderStatus, string]>> = {
  awaiting_payment: ['paid', 'Mark as paid'],
  paid: ['printing', 'Sent to printer'],
  printing: ['shipped', 'Mark as shipped'],
  shipped: ['delivered', 'Mark as delivered'],
};

export default function AdminPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [tab, setTab] = useState<OrderStatus | 'all'>('paid');
  const [open, setOpen] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (loading) return;
    if (!user) return router.replace('/login?next=/admin');
    api.allOrders().then(
      (r) => {
        setOrders(r.orders);
        if (!r.orders.some((o) => o.status === 'paid')) setTab('awaiting_payment');
      },
      (e) => setError(e.message),
    );
  }, [user, loading, router]);

  const list = useMemo(() => orders?.filter((o) => tab === 'all' || o.status === tab), [orders, tab]);
  const replace = (o: Order) => setOrders((all) => all!.map((x) => (x.number === o.number ? o : x)));

  return (
    <div data-tone="silver" className="min-h-[100svh]">
      <SiteHeader />
      <main className="mx-auto max-w-[1100px] px-5 pb-28 pt-4 sm:px-10">
        <h1 className="text-4xl font-medium tracking-[-0.04em]">Orders</h1>
        {error && (
          <div className="mt-8">
            <p className="text-bad">{error}</p>
            {user && !user.admin && <p className="mt-2 text-sm text-dim">Your account id is {user.id}. Add it to ADMIN_UIDS on the API to open this page.</p>}
          </div>
        )}
        {!orders && !error && <Loader2 className="mt-12 animate-spin text-dim" />}
        {orders && (
          <>
            <div role="tablist" aria-label="Status" className="no-scrollbar -mx-5 mt-6 flex gap-1 overflow-x-auto px-5">
              {TABS.map(([k, label]) => {
                const n = k === 'all' ? orders.length : orders.filter((o) => o.status === k).length;
                return (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={clsx('min-h-[44px] shrink-0 rounded-full px-4 text-[15px]', tab === k ? 'bg-fg text-ground' : 'text-dim hover:text-fg')}>
                    {label} {n > 0 && <span className="tabular-nums opacity-60">{n}</span>}
                  </button>
                );
              })}
            </div>
            {!list?.length && <p className="mt-10 text-dim">Nothing here.</p>}
            <ul className="mt-6 divide-y divide-fg/10 border-y border-fg/10 empty:hidden">
              {list?.map((o) => (
                <li key={o.number}>
                  <button type="button" aria-expanded={open === o.number} onClick={() => setOpen(open === o.number ? '' : o.number)} className="grid w-full grid-cols-[6rem_1fr_auto] items-center gap-4 py-4 text-left sm:grid-cols-[8rem_1fr_10rem_auto]">
                    <CardFace design={readCard(o.design)!} px={320} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{o.design.name}</span>
                      <span className="block truncate text-sm text-dim">
                        {o.number}, {cards(o.quantity)}
                      </span>
                    </span>
                    <span className="hidden text-sm text-dim sm:block">{day(o.createdAt)}</span>
                    <ChevronDown size={18} className={clsx('text-dim transition-transform', open === o.number && 'rotate-180')} />
                  </button>
                  {open === o.number && <Detail order={o} onChange={replace} />}
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}

function Detail({ order: o, onChange }: { order: Order; onChange: (o: Order) => void }) {
  const design = readCard(o.design)!;
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const next = NEXT[o.status];
  const act = async (name: string, job: () => Promise<unknown>) => {
    setBusy(name);
    setError('');
    await job().catch((e) => setError(e.message));
    setBusy('');
  };
  const move = (status: OrderStatus) =>
    act(status, async () => {
      onChange((await api.updateOrder(o.number, { status, note, ...(status === 'shipped' ? { tracking: note } : {}) })).order);
      setNote('');
    });
  const chip = o.url.replace('src=qr', 'src=nfc');
  const d = o.delivery;

  return (
    <div className="grid gap-8 pb-10 pt-2 lg:grid-cols-2 [&>*]:min-w-0">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <CardFace design={design} side="front" url={o.url} px={700} />
          <CardFace design={design} side="back" url={o.url} px={700} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button disabled={!!busy} onClick={() => act('pdf', async () => saveFile(await api.orderFile(o.number), `${o.number}.pdf`))} className="btn-solid px-5">
            {busy === 'pdf' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Print file (PDF)
          </button>
          {(['front', 'back'] as const).map((side) => (
            <button key={side} disabled={!!busy} onClick={() => act('svg', async () => saveFile(await printSvg({ design, url: o.url }, side), `${o.number}-${side}.svg`))} className="btn-line px-4">
              SVG {side}
            </button>
          ))}
        </div>
        <button
          onClick={() => navigator.clipboard.writeText(chip).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-fg/15 px-4 py-3 text-left text-sm"
        >
          <span className="min-w-0">
            <span className="block text-dim">Write this link to the chip</span>
            <span className="block truncate">{chip}</span>
          </span>
          {copied ? <Check size={16} /> : <Copy size={16} className="shrink-0 text-dim" />}
        </button>
      </div>
      <div className="space-y-5">
        <Rows
          rows={[
            ['Status', STATUS[o.status].label],
            ['Card', `${FINISHES[design.finish].label}, printed in ${INKS[inkOf(design)].label.toLowerCase()}`],
            ['Contact', <span key="c"><a href={`tel:${d.phone}`} className="underline underline-offset-4">{d.phone}</a><br />{o.email}</span>],
            ['Send to', [d.name, d.line1, d.line2, `${d.city} ${d.pin}`, d.state, d.country].filter(Boolean).join(', ')],
            ...(o.amount ? [['Total', rupees(o.amount)] as [string, string]] : []),
            ...(o.payment ? [['Paid', [day(o.payment.at), o.payment.provider === 'manual' ? 'by hand' : o.payment.provider, o.payment.reference].filter(Boolean).join(', ')] as [string, string]] : []),
            ...(o.tracking ? [['Tracking', o.tracking] as [string, string]] : []),
          ]}
        />
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        {next && (
          <div className="space-y-3">
            {(next[0] === 'paid' || next[0] === 'shipped') && (
              <input className="input" aria-label={next[0] === 'paid' ? 'Payment reference' : 'Tracking'} placeholder={next[0] === 'paid' ? 'UPI or bank reference (optional)' : 'Tracking number or link (optional)'} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            )}
            <div className="flex flex-wrap gap-2">
              <button disabled={!!busy} onClick={() => move(next[0])} className="btn-solid px-5">
                {busy === next[0] ? <Loader2 size={16} className="animate-spin" /> : next[1]}
              </button>
              {o.status !== 'shipped' && (
                <button disabled={!!busy} onClick={() => window.confirm(`Cancel ${o.number}?`) && move('cancelled')} className="btn px-4 text-dim hover:text-fg">
                  Cancel order
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
