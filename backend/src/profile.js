/**
 * profile.js — the shape of a Card profile page, its defaults, and the
 * sanitiser every write goes through.
 *
 * A profile is one Firestore document (card_profiles/{uid}). The public page
 * is rendered straight from it, so everything here is user-facing content.
 */

export const SECTION_TYPES = [
  'about',
  'banner',
  'social',
  'products',
  'videos',
  'gallery',
  'links',
  'buttons',
  'leadCapture',
  'contact',
];

export const LAYOUTS = ['stack', 'slider', 'grid2', 'grid3', 'grid4'];
export const BUTTON_SHAPES = ['square', 'rounded', 'pill'];
export const FONTS = ['inter', 'playfair', 'grotesk', 'cormorant', 'dmsans', 'manrope'];
export const PRESETS = ['graphite', 'silver', 'noir', 'ivory', 'midnight', 'forest', 'blush', 'mono'];

export const NETWORKS = [
  'instagram', 'linkedin', 'x', 'facebook', 'youtube', 'whatsapp',
  'telegram', 'github', 'behance', 'dribbble', 'spotify', 'snapchat',
  'threads', 'pinterest', 'website', 'email', 'phone', 'maps',
];

/** Handles live at the root of the site, so these can never be claimed. */
export const RESERVED_SLUGS = new Set([
  'api', 'login', 'signup', 'register', 'dashboard', 'admin', 'settings', 'demo',
  'about', 'design', 'order', 'orders', 'card', 'cards', 'supremo', 'pricing', 'help', 'support', 'terms', 'privacy', 'c', 'u', 'p',
  'static', 'public', 'assets', 'favicon.ico', 'robots.txt', 'sitemap.xml',
]);

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/;

export function normaliseSlug(raw) {
  return String(raw || '').trim().toLowerCase();
}

export function slugProblem(slug) {
  if (!SLUG_RE.test(slug)) return 'Use 3–30 lowercase letters, numbers or dashes';
  if (RESERVED_SLUGS.has(slug)) return 'That username isn’t available';
  return null;
}

const rid = () => Math.random().toString(36).slice(2, 10);

export const DEFAULT_THEME = {
  preset: 'graphite',
  bg: '#0b0b0c',
  surface: '#19191b',
  text: '#f0f1f3',
  muted: '#9a9ba3',
  accent: '#e4e5e9',
  accentText: '#0b0b0c',
  font: 'inter',
  buttonShape: 'rounded',
};

function section(type, title, extra = {}) {
  return { id: `${type}-${rid()}`, type, enabled: false, title, layout: 'stack', items: [], ...extra };
}

/** What a brand-new account starts with: every section present, the core ones on. */
export function defaultProfile({ uid, slug, name, email }) {
  return {
    uid,
    slug,
    published: true,
    name: name || '',
    headline: '',
    company: '',
    location: '',
    avatarUrl: '',
    coverUrl: '',
    phone: '',
    email: email || '',
    website: '',
    address: '',
    theme: { ...DEFAULT_THEME },
    sections: [
      { ...section('about', 'About'), enabled: true, text: '' },
      { ...section('social', 'Find me on'), enabled: true },
      { ...section('buttons', 'Quick actions'), enabled: true },
      section('banner', 'Banner', { imageUrl: '', link: '', text: '' }),
      section('products', 'Services'),
      section('videos', 'Videos'),
      section('gallery', 'Gallery', { layout: 'grid3' }),
      section('links', 'Links & files'),
      { ...section('leadCapture', 'Let’s connect'), enabled: true, text: 'Leave your details and I’ll get back to you.' },
      { ...section('contact', 'Contact'), enabled: true },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// ---------------------------------------------------------------------------
// Sanitising — clamp lengths, drop unknown keys, accept only safe URLs
// ---------------------------------------------------------------------------

const str = (v, max = 300) => String(v ?? '').slice(0, max);
const color = (v, fallback) => (/^#[0-9a-fA-F]{6}$/.test(String(v)) ? String(v) : fallback);
const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);

/** Only http(s), mailto, tel and our own Storage URLs. Blocks javascript: etc. */
export function safeUrl(v) {
  const s = str(v, 1000).trim();
  if (!s) return '';
  if (/^(https?:|mailto:|tel:|upi:)/i.test(s)) return s;
  if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(s)) return `https://${s}`;
  return '';
}

function cleanItem(type, it = {}) {
  switch (type) {
    case 'social':
      return { id: str(it.id, 40) || rid(), network: oneOf(it.network, NETWORKS, 'website'), value: str(it.value, 300) };
    case 'products':
      return {
        id: str(it.id, 40) || rid(),
        title: str(it.title, 120),
        price: str(it.price, 40),
        description: str(it.description, 500),
        imageUrl: safeUrl(it.imageUrl),
        link: safeUrl(it.link),
      };
    case 'videos':
      return { id: str(it.id, 40) || rid(), title: str(it.title, 120), url: safeUrl(it.url) };
    case 'gallery':
      return { id: str(it.id, 40) || rid(), imageUrl: safeUrl(it.imageUrl), caption: str(it.caption, 200) };
    case 'links':
      return {
        id: str(it.id, 40) || rid(),
        title: str(it.title, 120),
        url: safeUrl(it.url),
        kind: oneOf(it.kind, ['link', 'file'], 'link'),
      };
    case 'buttons':
      return {
        id: str(it.id, 40) || rid(),
        label: str(it.label, 60),
        url: safeUrl(it.url),
        icon: str(it.icon, 30) || 'link',
      };
    default:
      return null;
  }
}

function cleanSection(s = {}) {
  const type = oneOf(s.type, SECTION_TYPES, null);
  if (!type) return null;
  const out = {
    id: str(s.id, 60) || `${type}-${rid()}`,
    type,
    enabled: Boolean(s.enabled),
    title: str(s.title, 80),
    layout: oneOf(s.layout, LAYOUTS, 'stack'),
    items: Array.isArray(s.items)
      ? s.items.slice(0, 40).map((it) => cleanItem(type, it)).filter(Boolean)
      : [],
  };
  if (type === 'about' || type === 'leadCapture' || type === 'banner') out.text = str(s.text, 2000);
  if (type === 'banner') {
    out.imageUrl = safeUrl(s.imageUrl);
    out.link = safeUrl(s.link);
  }
  return out;
}

/** The physical card the owner designed. Null until they've been to the designer. */
function cleanCard(c) {
  if (!c || typeof c !== 'object') return null;
  return {
    name: str(c.name, 32),
    line: str(c.line, 40),
    finish: oneOf(c.finish, ['black', 'silver'], 'black'),
    lettering: oneOf(c.lettering, ['plain', 'dot'], 'plain'),
    qr: c.qr !== false,
  };
}

/** Turn an editor payload into the fields we are willing to store. */
export function sanitiseProfile(input = {}) {
  const t = input.theme || {};
  return {
    published: input.published !== false,
    name: str(input.name, 80),
    headline: str(input.headline, 120),
    company: str(input.company, 120),
    location: str(input.location, 120),
    avatarUrl: safeUrl(input.avatarUrl),
    coverUrl: safeUrl(input.coverUrl),
    phone: str(input.phone, 30),
    email: str(input.email, 120),
    website: safeUrl(input.website),
    address: str(input.address, 300),
    theme: {
      preset: oneOf(t.preset, [...PRESETS, 'custom'], 'custom'),
      bg: color(t.bg, DEFAULT_THEME.bg),
      surface: color(t.surface, DEFAULT_THEME.surface),
      text: color(t.text, DEFAULT_THEME.text),
      muted: color(t.muted, DEFAULT_THEME.muted),
      accent: color(t.accent, DEFAULT_THEME.accent),
      accentText: color(t.accentText, DEFAULT_THEME.accentText),
      font: oneOf(t.font, FONTS, 'inter'),
      buttonShape: oneOf(t.buttonShape, BUTTON_SHAPES, 'rounded'),
    },
    sections: Array.isArray(input.sections)
      ? input.sections.slice(0, 30).map(cleanSection).filter(Boolean)
      : [],
    ...(input.card ? { card: cleanCard(input.card) } : {}),
    updatedAt: new Date(),
  };
}

/** What a visitor's browser receives: the page content, without the account id or card order. */
export function publicProfile(p) {
  const { uid, id, createdAt, card, ...rest } = p;
  return { ...rest, sections: (p.sections || []).filter((s) => s.enabled) };
}
