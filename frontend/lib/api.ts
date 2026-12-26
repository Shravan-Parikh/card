import type { CardDesign } from './card';
import type { Delivery, Lead, Order, OrderTerms, Payment, Profile, Stats, User } from './types';

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:4000/api';
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

const TOKEN_KEY = 'card_token';
const REFRESH_KEY = 'card_refresh';

const ls = () => (typeof window === 'undefined' ? null : window.localStorage);

export const getToken = () => ls()?.getItem(TOKEN_KEY) ?? null;
const getRefreshToken = () => ls()?.getItem(REFRESH_KEY) ?? null;

export function setSession(s: { token: string; refreshToken?: string }) {
  ls()?.setItem(TOKEN_KEY, s.token);
  if (s.refreshToken) ls()?.setItem(REFRESH_KEY, s.refreshToken);
}

export function clearSession() {
  ls()?.removeItem(TOKEN_KEY);
  ls()?.removeItem(REFRESH_KEY);
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** Give up on a stalled connection instead of leaving someone on a spinner. */
function timeout(ms: number) {
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}

const OFFLINE = 'Can’t reach Supremo. Check your connection and try again.';
const offline = (): never => {
  throw new ApiError(OFFLINE, 0);
};

/** ID tokens last an hour; on a 401, swap the refresh token once and replay. */
let refreshing: Promise<string | null> | null = null;
function refreshSession(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return Promise.resolve(null);
  refreshing ??= fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })
    .catch(offline)
    .then(async (res) => {
      if (res.status >= 500 || res.status === 429) throw new ApiError(OFFLINE, res.status);
      if (!res.ok) {
        clearSession();
        return null;
      }
      const data = await res.json();
      setSession(data);
      return data.token as string;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function send(path: string, init: RequestInit, token: string | null) {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && !(init.body instanceof Blob)) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(`${API_BASE}${path}`, { ...init, headers }).catch(offline);
}

async function call(path: string, init: RequestInit = {}) {
  let res = await send(path, init, getToken());
  if (res.status === 401 && getRefreshToken()) {
    const fresh = await refreshSession();
    if (fresh) res = await send(path, init, fresh);
  }
  return res;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await call(path, init);
  if (res.status === 204) return {} as T;
  const text = await res.text().catch(offline);
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  return data as T;
}

type Session = { token: string; refreshToken: string; user: User };

export const api = {
  register: (body: { name: string; email: string; password: string; slug: string }) =>
    request<Session>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (email: string, password: string) =>
    request<Session>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  forgot: (email: string) =>
    request<{ message: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  me: () => request<{ user: User }>('/auth/me'),
  slugAvailable: (slug: string) =>
    request<{ available: boolean; reason: string | null }>(`/slugs/${encodeURIComponent(slug)}`),

  myProfile: () => request<{ profile: Profile | null }>('/me/profile'),
  saveProfile: (profile: Profile) =>
    request<{ profile: Profile }>('/me/profile', { method: 'PUT', body: JSON.stringify({ profile }), signal: timeout(25_000) }),
  setSlug: (slug: string) => request<{ slug: string }>('/me/slug', { method: 'PUT', body: JSON.stringify({ slug }) }),
  upload: (blob: Blob, kind: string) =>
    request<{ url: string }>(`/me/uploads?kind=${kind}`, {
      method: 'POST',
      body: blob,
      headers: { 'Content-Type': blob.type },
    }),
  leads: () => request<{ leads: Lead[] }>('/me/leads'),
  deleteLead: (id: string) => request<{ ok: boolean }>(`/me/leads/${id}`, { method: 'DELETE' }),
  stats: (days = 30) => request<Stats>(`/me/stats?days=${days}`),

  orderTerms: () => request<OrderTerms>('/orders/terms'),
  orders: () => request<{ orders: Order[] }>('/orders'),
  order: (number: string) => request<{ order: Order }>(`/orders/${number}`),
  placeOrder: (body: { key: string; design: CardDesign; quantity: number; delivery: Delivery }) =>
    request<{ order: Order; payment: Payment }>('/orders', { method: 'POST', body: JSON.stringify(body), signal: timeout(45_000) }),
  payOrder: (number: string) => request<{ payment: Payment }>(`/orders/${number}/pay`, { method: 'POST' }),
  cancelOrder: (number: string) => request<{ order: Order }>(`/orders/${number}/cancel`, { method: 'POST' }),

  // For whoever runs the shop
  allOrders: () => request<{ orders: Order[] }>('/orders/all'),
  updateOrder: (number: string, body: { status?: string; tracking?: string; note?: string }) =>
    request<{ order: Order }>(`/orders/${number}`, { method: 'PUT', body: JSON.stringify(body) }),
  orderFile: async (number: string) => {
    const res = await call(`/orders/${number}/file`);
    if (!res.ok) throw new ApiError((await res.json().catch(() => ({}))).error || 'Couldn’t get the print file', res.status);
    return res.blob();
  },

  // Public (no token needed)
  submitLead: (slug: string, body: { name: string; phone: string; email: string; note: string }) =>
    request<{ ok: boolean }>(`/public/${slug}/leads`, { method: 'POST', body: JSON.stringify(body) }),
};

/** Tell the website a page changed, so it swaps in the new version straight away. */
export const refreshPage = (slug: string) => void fetch(`/refresh/${slug}`, { method: 'POST', keepalive: true }).catch(() => {});

/** Fire-and-forget analytics beacon. Never blocks navigation. */
export function track(slug: string, type: 'view' | 'click' | 'save', target = '', source = 'link') {
  try {
    const body = JSON.stringify({ type, target, source });
    const url = `${API_BASE}/public/${slug}/events`;
    fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(
      () => {},
    );
  } catch {
    /* analytics must never break the page */
  }
}

export const vcardUrl = (slug: string) => `${API_BASE}/public/${slug}/vcard?origin=${encodeURIComponent(SITE_URL)}`;
export const profileUrl = (slug: string) => `${SITE_URL}/${slug}`;
