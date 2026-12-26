/**
 * Card orders, from "place order" to "delivered".
 *
 *   awaiting_payment → paid → printing → shipped → delivered      (or cancelled)
 *
 * Orders are written with the server's own identity, never the customer's, and
 * card_orders and card_order_files have no security rules, so nobody can read or change one except
 * through these routes. The design is frozen into the order, and its print file
 * is made there and then, so what they approved is what gets printed.
 */
import { Router } from 'express';
import { createHash, randomUUID } from 'node:crypto';
import { createDocIfAbsent, getDoc, queryCollection, serverToken, setDoc, FirebaseError } from '../firebase.js';
import { config } from '../config.js';
import { cleanCard } from '../card.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { paymentsReady, readPayment, startPayment } from '../payments.js';
import { USERS } from './auth.js';
import { handle } from './util.js';

const router = Router();
const ORDERS = 'card_orders';
const FILES = 'card_order_files';
const STATUSES = ['awaiting_payment', 'paid', 'printing', 'shipped', 'delivered', 'cancelled'];
const MAX_UNPAID = 5;
const MAX_QUANTITY = 50;

const fail = (status, message) => {
  throw new FirebaseError(message, status);
};
const line = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Short enough to read out on the phone, with no lookalike characters. */
function orderNumber(seed) {
  const abc = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
  return `SUP-${Array.from(createHash('sha256').update(seed).digest().subarray(0, 6), (b) => abc[b % abc.length]).join('')}`;
}

function cleanDelivery(d = {}) {
  const out = {
    name: line(d.name, 80),
    phone: line(d.phone, 20),
    line1: line(d.line1, 120),
    line2: line(d.line2, 120),
    city: line(d.city, 60),
    state: line(d.state, 60),
    pin: line(d.pin, 12),
    country: line(d.country, 60) || 'India',
  };
  if (!out.name || !out.line1 || !out.city || !out.state || !out.pin) fail(400, 'Fill in the full delivery address');
  if (out.phone.replace(/\D/g, '').length < 10) fail(400, 'Add a phone number with at least 10 digits');
  if (/^india$/i.test(out.country) && !/^[1-9]\d{2}\s?\d{3}$/.test(out.pin)) fail(400, 'A PIN code has 6 digits');
  return out;
}

const forCustomer = ({ id, uid, key, payment, ...o }) => ({
  ...o,
  paidAt: payment?.at || null,
  history: (o.history || []).map(({ status, at }) => ({ status, at })),
});
const forAdmin = ({ id, uid, key, ...o }) => o;
const newestFirst = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt));

async function findOrder(raw) {
  const number = String(raw || '').toUpperCase();
  const order = /^SUP-[0-9A-Z]{6}$/.test(number) ? await getDoc(ORDERS, number, await serverToken()) : null;
  return order || fail(404, 'We can’t find that order');
}
async function ownOrder(req) {
  const order = await findOrder(req.params.number);
  // The same answer as a wrong number, so numbers can't be guessed at.
  return order.uid === req.user.uid ? order : fail(404, 'We can’t find that order');
}
const update = async (order, changes) => ({ ...order, ...(await setDoc(ORDERS, order.number, { ...changes, updatedAt: new Date() }, await serverToken())) });
const step = (order, status, by, note = '') => [...(order.history || []), { status, at: new Date().toISOString(), by, note }];

// --- The print file --------------------------------------------------------------

/** A database record holds 1 MB at most. Bigger files are drawn again from the frozen design. */
const FILE_MAX = 1_000_000;

/**
 * The website draws it, with the same code as the preview the customer approved.
 * Kept in the database and not in Storage: this project's bucket can be read by
 * anyone, and the file has the customer's details on it.
 */
async function makePrintFile(order) {
  const res = await fetch(`${config.siteUrl}/print`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ design: order.design, url: order.url, number: order.number, quantity: order.quantity }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) fail(502, `Couldn’t make the print file (${res.status})`);
  const pdf = Buffer.from(await res.arrayBuffer());
  if (pdf.length <= FILE_MAX) await setDoc(FILES, order.number, { pdf, createdAt: new Date() }, await serverToken());
  return pdf;
}

// --- Payment ---------------------------------------------------------------------

/**
 * The one way an order becomes paid. Safe to call twice: providers repeat themselves.
 * `amount` is in rupees; leave it out when a person is confirming by hand.
 */
export async function markPaid(number, { provider, reference = '', amount = null, by = provider }) {
  const order = await findOrder(number);
  if (order.payment && order.payment.reference === reference) return order;
  if (order.payment) return update(order, { history: step(order, order.status, by, `Paid again: ${provider} ${reference}`) });
  if (amount !== null && order.amount && amount < order.amount) {
    return update(order, { history: step(order, order.status, by, `Only ₹${amount} of ₹${order.amount} received: ${provider} ${reference}`) });
  }
  return update(order, {
    status: 'paid',
    payment: { provider, reference, amount: amount ?? order.amount, at: new Date().toISOString() },
    history: step(order, 'paid', by, reference),
  });
}

/** Called by the payment provider, not by people. */
router.post(
  '/payment',
  handle(async (req, res) => {
    const paid = await readPayment(req);
    if (paid) await markPaid(paid.number, paid);
    res.json({ ok: true });
  }),
);

/** What the order page needs before anyone signs in. */
router.get('/terms', (_req, res) => res.json({ price: config.cardPrice, payOnline: paymentsReady, maxQuantity: MAX_QUANTITY }));

router.use(requireAuth);

const pay = async (order) => (order.status === 'awaiting_payment' ? startPayment({ ...order, returnUrl: `${config.siteUrl}/orders/${order.number}` }) : null);

// --- Customers -------------------------------------------------------------------

router.get(
  '/',
  handle(async (req, res) => {
    const list = await queryCollection(ORDERS, { idToken: await serverToken(), where: { field: 'uid', value: req.user.uid }, limit: 200 });
    res.json({ orders: list.sort(newestFirst).map(forCustomer) });
  }),
);

router.post(
  '/',
  handle(async (req, res) => {
    const design = cleanCard(req.body?.design);
    if (design?.v !== 2 || !design.name.trim()) fail(400, 'Put a name on the card first');
    const delivery = cleanDelivery(req.body?.delivery);
    const quantity = Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(Number(req.body?.quantity)) || 1));
    // Made once per visit to the order page, so a repeated tap or a retry can't order twice.
    const key = line(req.body?.key, 60) || randomUUID();

    const token = await serverToken();
    const { uid } = req.user;
    const [user, mine] = await Promise.all([
      getDoc(USERS, uid, req.idToken),
      queryCollection(ORDERS, { idToken: token, where: { field: 'uid', value: uid }, limit: 200 }),
    ]);
    const repeat = mine.find((o) => o.key === key);
    if (repeat) return res.json({ order: forCustomer(repeat), payment: await pay(repeat) });
    if (!user?.slug) fail(409, 'Pick a username first. It’s the link your card opens.');
    if (mine.filter((o) => o.status === 'awaiting_payment').length >= MAX_UNPAID) {
      fail(429, `You have ${MAX_UNPAID} orders waiting for payment. Pay for one or cancel it first.`);
    }

    const at = new Date().toISOString();
    const order = {
      uid,
      key,
      status: 'awaiting_payment',
      design,
      quantity,
      // Rupees for the whole order. 0 until a price is set.
      amount: config.cardPrice * quantity,
      slug: user.slug,
      url: `${config.siteUrl}/${user.slug}?src=qr`,
      email: user.email || req.user.email,
      delivery,
      payment: null,
      tracking: '',
      history: [{ status: 'awaiting_payment', at, by: 'customer', note: '' }],
      createdAt: at,
      updatedAt: at,
    };
    for (let n = 0; !order.number; n++) {
      const number = orderNumber(`${uid}/${key}/${n}`);
      if (await createDocIfAbsent(ORDERS, number, { ...order, number }, token)) order.number = number;
      else {
        const there = await getDoc(ORDERS, number, token);
        // Two taps at the same instant: the other one got here first.
        if (there?.uid === uid && there.key === key) return res.json({ order: forCustomer(there), payment: await pay(there) });
        if (n > 4) fail(503, 'We couldn’t save that order. Try again.');
      }
    }
    // The order is safe now. If either of these fails, it's made again when it's next needed.
    await Promise.all([
      makePrintFile(order).catch((e) => console.error(`Print file for ${order.number}:`, e.message)),
      setDoc(USERS, uid, { card: design }, req.idToken).catch(() => {}),
    ]);
    res.status(201).json({ order: forCustomer(order), payment: await pay(order) });
  }),
);

// --- The person running the shop ---------------------------------------------------

router.get(
  '/all',
  requireAdmin,
  handle(async (_req, res) => {
    const list = await queryCollection(ORDERS, { idToken: await serverToken(), orderBy: { field: 'createdAt' }, limit: 500 });
    res.json({ orders: list.map(forAdmin) });
  }),
);

router.get(
  '/:number/file',
  requireAdmin,
  handle(async (req, res) => {
    const order = await findOrder(req.params.number);
    const kept = await getDoc(FILES, order.number, await serverToken()).catch(() => null);
    const pdf = kept?.pdf || (await makePrintFile(order));
    res.type('application/pdf').set('Content-Disposition', `attachment; filename="${order.number}.pdf"`).send(pdf);
  }),
);

router.put(
  '/:number',
  requireAdmin,
  handle(async (req, res) => {
    const order = await findOrder(req.params.number);
    const status = req.body?.status ?? order.status;
    const note = line(req.body?.note, 200);
    const by = req.user.email || req.user.uid;
    if (!STATUSES.includes(status)) fail(400, 'Unknown status');
    if (status === 'paid' && !order.payment) {
      return res.json({ order: forAdmin(await markPaid(order.number, { provider: 'manual', reference: note, by })) });
    }
    if (!order.payment && !['awaiting_payment', 'cancelled'].includes(status)) fail(409, 'Mark it as paid first');
    const changes = {};
    if (status !== order.status) Object.assign(changes, { status, history: step(order, status, by, note) });
    if (req.body?.tracking !== undefined) changes.tracking = line(req.body.tracking, 200);
    res.json({ order: forAdmin(Object.keys(changes).length ? await update(order, changes) : order) });
  }),
);

// --- One order, for its owner --------------------------------------------------------

router.get(
  '/:number',
  handle(async (req, res) => res.json({ order: forCustomer(await ownOrder(req)) })),
);

router.post(
  '/:number/pay',
  handle(async (req, res) => {
    const order = await ownOrder(req);
    if (order.status !== 'awaiting_payment') fail(409, 'This order isn’t waiting for payment');
    res.json({ payment: await pay(order) });
  }),
);

router.post(
  '/:number/cancel',
  handle(async (req, res) => {
    const order = await ownOrder(req);
    if (order.status !== 'awaiting_payment') fail(409, 'This order is already paid for. Contact us to change it.');
    res.json({ order: forCustomer(await update(order, { status: 'cancelled', history: step(order, 'cancelled', 'customer') })) });
  }),
);

export default router;
