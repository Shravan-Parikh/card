/**
 * payments.js — the only file to change when a payment provider is added.
 *
 * Everything around it is already in place. An order is saved with the exact
 * design and its print file before payment, and marked paid by markPaid() in
 * orders.js, whoever calls it: a provider's webhook, or a person on /admin who
 * has seen the money arrive.
 *
 * To plug one in (Razorpay, Cashfree, Stripe…):
 *   1. Set CARD_PRICE (rupees) and the provider's keys as env on card-api.
 *   2. startPayment(): create a payment for `order.amount`, with `order.number`
 *      as its reference, and return { url } of the provider's payment page.
 *      Send people back to `order.returnUrl` afterwards.
 *   3. readPayment(): check the webhook's signature against `req.rawBody`, and
 *      return { number, provider, reference, amount } for a successful payment.
 *      Throw if the signature is wrong. Return null for events to ignore.
 *   4. Point the provider's webhook at POST /api/orders/payment.
 *
 * Until then startPayment() returns null and the site says "we'll contact you".
 */

/** True once customers can pay on the site. */
export const paymentsReady = false;

/** @returns {Promise<{ url: string } | null>} */
export async function startPayment(_order) {
  return null;
}

/** @returns {Promise<{ number: string, provider: string, reference: string, amount: number } | null>} */
export async function readPayment(_req) {
  return null;
}
