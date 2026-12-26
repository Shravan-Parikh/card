'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Minus, Plus } from 'lucide-react';
import CardFace from '@/components/CardFace';
import { Rows, rupees, shortLink } from '@/components/orders/bits';
import { SiteHeader } from '@/components/Site';
import { api, profileUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { FINISHES, INKS, inkOf, loadCard, readCard, storeCard, type CardDesign } from '@/lib/card';
import { forget, keep, kept } from '@/lib/keep';
import type { Delivery, OrderTerms } from '@/lib/types';

const FORM = 'supremo_delivery';
const BLANK: Delivery = { name: '', phone: '', line1: '', line2: '', city: '', state: '', pin: '', country: 'India' };
type Typed = { key: string; quantity: number; delivery: Delivery };
const start = (): Typed => ({ key: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`, quantity: 1, delivery: BLANK });

export default function OrderPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [design, setDesign] = useState<CardDesign | null>(null);
  const [form, setForm] = useState<Typed | null>(null);
  const [terms, setTerms] = useState<OrderTerms | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (loading) return;
    if (!user) return router.replace('/signup?next=/order');
    const here = loadCard();
    if (here?.name.trim()) setDesign(here);
    // A different device from the one they designed on: use the card saved to their account.
    else
      api
        .myProfile()
        .then(({ profile }) => {
          const saved = readCard(profile?.card);
          if (!saved?.name.trim()) return router.replace('/design');
          storeCard(saved);
          setDesign(saved);
        })
        .catch((e) => setError(e.message));
  }, [user, loading, router]);
  useEffect(() => {
    setForm(kept<Typed>(FORM) || start());
    api.orderTerms().then(setTerms, () => {});
  }, []);
  useEffect(() => {
    if (form) keep(FORM, form);
  }, [form]);
  // Most people order their own card, so start with the name on it.
  const name = design?.name.trim();
  useEffect(() => {
    if (name) setForm((f) => f && (f.delivery.name ? f : { ...f, delivery: { ...f.delivery, name } }));
  }, [name]);

  if (!user || !design || !form)
    return (
      <div data-tone="silver" className="grid min-h-[100svh] place-items-center">
        {error ? <p className="px-6 text-center text-bad">{error}</p> : <Loader2 className="animate-spin text-dim" />}
      </div>
    );

  const url = `${profileUrl(user.slug)}?src=qr`;
  const { delivery, quantity } = form;
  const set = (p: Partial<Delivery>) => setForm({ ...form, delivery: { ...delivery, ...p } });
  const count = (n: number) => setForm({ ...form, quantity: Math.max(1, Math.min(terms?.maxQuantity || 50, n)) });

  const place = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { order, payment } = await api.placeOrder({ ...form, design });
      forget(FORM);
      if (payment) window.location.href = payment.url;
      else router.push(`/orders/${order.number}?new=1`);
    } catch (err) {
      setError(err instanceof Error && err.name !== 'AbortError' ? err.message : 'That took too long. Check your connection and try again. You won’t be charged or ordered twice.');
      setBusy(false);
    }
  };

  const field = (k: keyof Delivery, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input" required maxLength={120} value={delivery[k]} onChange={(e) => set({ [k]: e.target.value })} {...props} />
    </label>
  );

  return (
    <div data-tone="silver" className="min-h-[100svh]">
      <SiteHeader />
      <main className="mx-auto grid max-w-[1200px] gap-x-16 gap-y-12 px-5 pb-28 pt-4 sm:px-10 lg:grid-cols-[1.1fr_1fr] [&>*]:min-w-0">
        <div>
          <h1 className="text-4xl font-medium tracking-[-0.04em] sm:text-5xl">Check your card</h1>
          <p className="mt-3 text-dim">It’s printed exactly like this.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <CardFace design={design} side="front" url={url} px={1100} />
            <CardFace design={design} side="back" url={url} px={1100} />
          </div>
          <div className="mt-8">
            <Rows
              rows={[
                ['Name', design.name],
                ...(design.line.trim() ? [['Tagline', design.line] as [string, string]] : []),
                ['Metal', `${FINISHES[design.finish].label}, printed in ${INKS[inkOf(design)].label.toLowerCase()}`],
                ['A tap opens', shortLink(url)],
              ]}
            />
          </div>
          <Link href="/design" className="btn-line mt-6 px-5">
            Change the design
          </Link>
        </div>

        <form onSubmit={place} className="space-y-10 lg:pt-2">
          <section>
            <h2 className="mb-4 text-xl font-medium tracking-[-0.02em]">How many</h2>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="One less" disabled={quantity <= 1} onClick={() => count(quantity - 1)} className="btn-line w-12 px-0 disabled:opacity-30">
                <Minus size={17} />
              </button>
              <output aria-label="Cards" className="w-14 text-center text-2xl font-medium tabular-nums">
                {quantity}
              </output>
              <button type="button" aria-label="One more" disabled={quantity >= (terms?.maxQuantity || 50)} onClick={() => count(quantity + 1)} className="btn-line w-12 px-0 disabled:opacity-30">
                <Plus size={17} />
              </button>
            </div>
            {quantity > 1 && <p className="mt-3 text-sm text-dim">All {quantity} are the same and open your page.</p>}
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-medium tracking-[-0.02em]">Where to send it</h2>
            {field('name', 'Full name', { autoComplete: 'shipping name', maxLength: 80 })}
            {field('phone', 'Phone', { type: 'tel', autoComplete: 'shipping tel', maxLength: 20 })}
            {field('line1', 'Flat, building, street', { autoComplete: 'shipping address-line1' })}
            {field('line2', 'Area or landmark (optional)', { autoComplete: 'shipping address-line2', required: false })}
            <div className="grid grid-cols-2 gap-4">
              {field('city', 'City', { autoComplete: 'shipping address-level2', maxLength: 60 })}
              {field('pin', 'PIN code', { autoComplete: 'shipping postal-code', maxLength: 12, inputMode: /^india$/i.test(delivery.country.trim()) ? 'numeric' : 'text' })}
              {field('state', 'State', { autoComplete: 'shipping address-level1', maxLength: 60 })}
              {field('country', 'Country', { autoComplete: 'shipping country-name', maxLength: 60 })}
            </div>
          </section>

          <section className="space-y-5">
            <label className="flex cursor-pointer items-start gap-3 text-[15px]">
              <input type="checkbox" required checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--fg))]" />
              <span>I’ve checked the spelling. Once it’s printed, it can’t be changed.</span>
            </label>
            {Boolean(terms?.price) && (
              <div className="flex items-baseline justify-between border-t border-fg/15 pt-4">
                <span className="text-dim">Total</span>
                <span className="text-2xl font-medium tabular-nums">{rupees(terms!.price * quantity)}</span>
              </div>
            )}
            {error && <p role="alert" className="text-sm text-bad">{error}</p>}
            <button disabled={busy} className="btn-solid h-[52px] w-full text-base">
              {busy ? <Loader2 size={18} className="animate-spin" /> : terms?.payOnline ? 'Pay and order' : 'Place order'}
            </button>
            {terms && !terms.payOnline && <p className="text-sm text-dim">Nothing to pay now. We’ll contact you about payment, and print your card once that’s done.</p>}
          </section>
        </form>
      </main>
    </div>
  );
}
