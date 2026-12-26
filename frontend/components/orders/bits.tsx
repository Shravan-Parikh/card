import type { OrderStatus } from '@/lib/types';

export const STATUS: Record<OrderStatus, { label: string; next: string }> = {
  awaiting_payment: { label: 'Waiting for payment', next: 'We have your design. It goes to print once it’s paid for.' },
  paid: { label: 'Paid', next: 'Your card is next in line to be printed.' },
  printing: { label: 'Printing', next: 'Your card is being made.' },
  shipped: { label: 'On its way', next: 'Your card has left us.' },
  delivered: { label: 'Delivered', next: 'Tap it on a phone to see your page.' },
  cancelled: { label: 'Cancelled', next: 'This order won’t be made.' },
};

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const cards = (n: number) => (n === 1 ? '1 card' : `${n} cards`);
/** The link without the parts nobody needs to read. */
export const shortLink = (url: string) => url.replace(/^https?:\/\//, '').replace(/\?.*$/, '');

export function Rows({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-fg/10 border-y border-fg/10">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 py-3 text-[15px]">
          <dt className="text-dim">{k}</dt>
          <dd className="min-w-0 break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
