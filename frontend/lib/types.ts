import type { CardDesign } from './card';

export type SectionType =
  | 'about'
  | 'banner'
  | 'social'
  | 'products'
  | 'videos'
  | 'gallery'
  | 'links'
  | 'buttons'
  | 'leadCapture'
  | 'contact';

export type Layout = 'stack' | 'slider' | 'grid2' | 'grid3' | 'grid4';
export type ButtonShape = 'square' | 'rounded' | 'pill';
export type FontKey = 'inter' | 'playfair' | 'grotesk' | 'cormorant' | 'dmsans' | 'manrope';

export interface SocialItem { id: string; network: string; value: string }
export interface ProductItem { id: string; title: string; price: string; description: string; imageUrl: string; link: string }
export interface VideoItem { id: string; title: string; url: string }
export interface GalleryItem { id: string; imageUrl: string; caption: string }
export interface LinkItem { id: string; title: string; url: string; kind: 'link' | 'file' }
export interface ButtonItem { id: string; label: string; url: string; icon: string }

export type AnyItem = SocialItem | ProductItem | VideoItem | GalleryItem | LinkItem | ButtonItem;

export interface Section {
  id: string;
  type: SectionType;
  enabled: boolean;
  title: string;
  layout: Layout;
  items: AnyItem[];
  text?: string;
  imageUrl?: string;
  link?: string;
}

export interface Theme {
  preset: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  font: FontKey;
  buttonShape: ButtonShape;
}

export interface Profile {
  slug: string;
  published: boolean;
  name: string;
  headline: string;
  company: string;
  location: string;
  avatarUrl: string;
  coverUrl: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  theme: Theme;
  sections: Section[];
  /** The physical card, once designed. Never sent to visitors. */
  card?: CardDesign | null;
  updatedAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  slug: string;
  /** Runs the shop: can open /admin. */
  admin?: boolean;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  note: string;
  createdAt: string;
}

export interface Stats {
  days: number;
  totals: { view: number; click: number; save: number; lead: number };
  sources: { nfc: number; qr: number; link: number };
  series: { day: string; view: number; click: number }[];
  topLinks: { target: string; count: number }[];
}

export type OrderStatus = 'awaiting_payment' | 'paid' | 'printing' | 'shipped' | 'delivered' | 'cancelled';

export interface Delivery {
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pin: string;
  country: string;
}

export interface Order {
  number: string;
  status: OrderStatus;
  /** Frozen when the order was placed. */
  design: CardDesign;
  quantity: number;
  /** Rupees for the whole order. 0 when no price was set. */
  amount: number;
  slug: string;
  /** What the QR code opens. */
  url: string;
  email: string;
  delivery: Delivery;
  tracking: string;
  createdAt: string;
  paidAt?: string | null;
  payment?: { provider: string; reference: string; amount: number; at: string } | null;
  history: { status: OrderStatus; at: string; by?: string; note?: string }[];
}

/** Where to send someone to pay. Null until a payment provider is connected. */
export type Payment = { url: string } | null;
export interface OrderTerms { price: number; payOnline: boolean; maxQuantity: number }
