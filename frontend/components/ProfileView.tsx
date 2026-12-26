'use client';

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  ArrowUpRight,
  Calendar,
  Check,
  Download,
  FileText,
  Globe,
  Link as LinkIcon,
  Mail,
  MapPin,
  Phone,
  Plus,
  Share2,
  ShoppingBag,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Mark, Wordmark } from '@/components/Logo';
import { api, track, vcardUrl } from '@/lib/api';
import { embedUrl } from '@/lib/image';
import { media } from '@/lib/media';
import { openContact } from '@/lib/contact';
import { useAuth } from '@/lib/auth';
import { NETWORKS } from '@/lib/networks';
import { ADD_PROMPT, isEmpty, linkName, shownItems } from '@/lib/sections';
import { FONTS, SHAPES } from '@/lib/themes';
import type {
  ButtonItem,
  GalleryItem,
  Layout,
  LinkItem,
  ProductItem,
  Profile,
  Section,
  SocialItem,
  VideoItem,
} from '@/lib/types';

type Mode = 'live' | 'preview';

export const BUTTON_ICONS: Record<string, typeof LinkIcon> = {
  link: LinkIcon,
  calendar: Calendar,
  wallet: Wallet,
  shop: ShoppingBag,
  mail: Mail,
  phone: Phone,
  globe: Globe,
  file: FileText,
};

const initials = (name: string) =>
  name
    .replace(/^(Adv\.|Dr\.|Mr\.|Ms\.|Mrs\.)\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

export default function ProfileView({
  profile,
  mode = 'live',
  source = 'link',
  onEdit,
}: {
  profile: Profile;
  mode?: Mode;
  source?: string;
  /** Owner's preview: open a section to fill it in. */
  onEdit?: (s: Section) => void;
}) {
  const { user } = useAuth();
  const { theme } = profile;
  const [connectOpen, setConnectOpen] = useState(false);
  const live = mode === 'live';
  const shape = SHAPES[theme.buttonShape] || SHAPES.rounded;

  useEffect(() => {
    if (live && profile.slug) track(profile.slug, 'view', '', source);
  }, [live, profile.slug, source]);

  const onLink = (label: string) => {
    if (live) track(profile.slug, 'click', label);
  };

  const style = {
    '--bg': theme.bg,
    '--surface': theme.surface,
    '--text': theme.text,
    '--muted': theme.muted,
    '--accent': theme.accent,
    '--accent-text': theme.accentText,
    '--radius': shape.radius,
    '--field': shape.field,
    '--panel': shape.panel,
    fontFamily: FONTS[theme.font]?.css,
    background: theme.bg,
    color: theme.text,
  } as CSSProperties;

  const share = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (navigator.share) await navigator.share({ title: profile.name, url }).catch(() => {});
    else await navigator.clipboard?.writeText(url);
  };

  const sections = profile.sections.filter((s) => s.enabled);
  // Owners looking at their own live page get the same prompts, which visitors never see.
  const isOwner = live && !!user?.slug && user.slug === profile.slug;
  const edit =
    onEdit ||
    (isOwner
      ? (s: Section) => {
          window.location.href = s.type === 'contact' ? '/dashboard?tab=profile' : `/dashboard?tab=sections&edit=${encodeURIComponent(s.id)}`;
        }
      : undefined);

  return (
    <div style={style} className="min-h-full w-full">
      <div className="mx-auto max-w-md pb-10">
        {/* Cover + identity */}
        <div className="relative">
          <div
            className="h-44 w-full bg-cover bg-center"
            style={{
              backgroundImage: profile.coverUrl
                ? `linear-gradient(to bottom, transparent 40%, ${theme.bg}), url(${media(profile.coverUrl)})`
                : `radial-gradient(120% 90% at 20% 0%, ${theme.accent}30, transparent 60%), linear-gradient(${theme.surface}, ${theme.bg})`,
            }}
          />
          {live && (
            <button
              onClick={share}
              aria-label="Share"
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white backdrop-blur"
            >
              <Share2 size={16} />
            </button>
          )}
          <div className="-mt-14 flex flex-col items-center px-6 text-center">
            <div
              className="grid h-28 w-28 place-items-center overflow-hidden rounded-full text-3xl font-semibold shadow-xl"
              style={{ background: theme.surface, boxShadow: `0 0 0 4px ${theme.bg}, 0 0 0 5px ${theme.accent}66` }}
            >
              {profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={media(profile.avatarUrl)} fetchPriority="high" alt={profile.name} className="h-full w-full object-cover" />
              ) : (
                <span style={{ color: theme.accent }}>{initials(profile.name || '?')}</span>
              )}
            </div>
            <h1 className="mt-4 text-[28px] font-semibold leading-tight tracking-[-0.03em]">{profile.name || 'Your name'}</h1>
            {profile.headline && <p className="mt-1 text-sm" style={{ color: theme.muted }}>{profile.headline}</p>}
            {(profile.company || profile.location) && (
              <p className="mt-1 text-sm" style={{ color: theme.muted }}>
                {[profile.company, profile.location].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
        </div>

        {/* Built-in actions: Save Contact + Connect */}
        <div className="mt-6 grid grid-cols-2 gap-3 px-5">
          <a
            href={profile.slug ? vcardUrl(profile.slug) : '#'}
            onClick={(e) => {
              if (live) openContact(e, profile);
              else e.preventDefault();
            }}
            className="flex items-center justify-center gap-2 whitespace-nowrap px-3 py-3 text-sm font-semibold transition active:scale-[.98]"
            style={{ background: theme.accent, color: theme.accentText, borderRadius: 'var(--radius)' }}
          >
            <UserPlus size={16} className="shrink-0" /> Save contact
          </a>
          <button
            onClick={() => setConnectOpen(true)}
            className="flex items-center justify-center gap-2 whitespace-nowrap border px-3 py-3 text-sm font-semibold transition active:scale-[.98]"
            style={{ borderColor: `${theme.accent}88`, color: theme.text, borderRadius: 'var(--radius)' }}
          >
            <Users size={16} /> Connect
          </button>
        </div>

        <div className="mt-6 space-y-4 px-5">
          {sections.map((s) =>
            !isEmpty(s, profile) ? (
              <SectionBlock key={s.id} section={s} profile={profile} mode={mode} onLink={onLink} />
            ) : edit ? (
              <button
                key={s.id}
                onClick={() => edit(s)}
                className="flex w-full items-center gap-3 px-5 py-4 text-left"
                style={{ border: '1px dashed color-mix(in srgb, var(--muted) 55%, transparent)', borderRadius: 'var(--field)' }}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium">{s.title}</span>
                  <span className="mt-0.5 block text-sm" style={{ color: 'var(--muted)' }}>
                    {ADD_PROMPT[s.type]}
                  </span>
                </span>
                <Plus size={18} className="shrink-0" />
              </button>
            ) : null,
          )}
          {edit && sections.some((s) => isEmpty(s, profile)) && (
            <p className="text-center text-sm" style={{ color: 'var(--muted)' }}>
              Only you see the dashed boxes.
            </p>
          )}
        </div>

        <a href="/" aria-label="Made with Supremo" className="mx-auto mt-10 flex w-fit items-center gap-2 p-3" style={{ color: theme.muted }}>
          <Mark size={18} /> <Wordmark height={14} className="translate-y-[2px]" />
        </a>
      </div>

      {connectOpen && (
        <div
          className={clsx(
            live ? 'fixed sm:items-center' : 'absolute',
            'inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm',
          )}
        >
          <div
            className="w-full max-w-md rounded-t-3xl p-6 sm:rounded-3xl"
            style={{ background: theme.surface, color: theme.text, fontFamily: FONTS[theme.font]?.css, ...style }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Share your details with {profile.name.split(' ')[0] || 'me'}</h3>
              <button onClick={() => setConnectOpen(false)} aria-label="Close" style={{ color: theme.muted }}>
                <X size={20} />
              </button>
            </div>
            <LeadForm profile={profile} mode={mode} onDone={() => setTimeout(() => setConnectOpen(false), 1400)} />
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Card({ title, children, bare }: { title?: string; children: ReactNode; bare?: boolean }) {
  return (
    <section
      className={clsx(!bare && 'p-5')}
      style={bare ? undefined : { background: 'var(--surface)', borderRadius: 'var(--panel)' }}
    >
      {title && (
        <h2 className="mb-3 text-sm font-medium" style={{ color: 'var(--muted)' }}>
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

function Items({ layout, children }: { layout: Layout; children: ReactNode[] }) {
  if (layout === 'slider') {
    return (
      <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {children.map((c, i) => (
          <div key={i} className="w-[78%] shrink-0 snap-start">
            {c}
          </div>
        ))}
      </div>
    );
  }
  const cols = { stack: 'grid-cols-1', grid2: 'grid-cols-2', grid3: 'grid-cols-3', grid4: 'grid-cols-4' }[layout];
  return <div className={clsx('grid gap-3', cols)}>{children}</div>;
}

function SectionBlock({
  section: s,
  profile,
  mode,
  onLink,
}: {
  section: Section;
  profile: Profile;
  mode: Mode;
  onLink: (label: string) => void;
}) {
  const ext = { target: '_blank', rel: 'noopener noreferrer' };

  switch (s.type) {
    case 'about':
      return s.text ? (
        <Card title={s.title}>
          <p className="whitespace-pre-line text-[15px] leading-relaxed" style={{ color: 'var(--text)', opacity: 0.9 }}>
            {s.text}
          </p>
        </Card>
      ) : null;

    case 'banner':
      if (!s.imageUrl && !s.text) return null;
      return (
        <a href={s.link || undefined} {...ext} onClick={() => s.link && onLink(s.title || 'Banner')} className="block">
          <div
            className="relative flex aspect-[16/7] items-end overflow-hidden bg-cover bg-center p-4"
            style={{
              borderRadius: 'var(--panel)',
              ...(s.imageUrl ? { backgroundImage: `url(${media(s.imageUrl)})` } : { background: 'var(--accent)' }),
            }}
          >
            {s.text && (
              <p
                className="relative z-10 text-lg font-semibold"
                style={{ color: s.imageUrl ? '#fff' : 'var(--accent-text)' }}
              >
                {s.text}
              </p>
            )}
            {s.imageUrl && s.text && <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />}
          </div>
        </a>
      );

    case 'social': {
      const items = shownItems(s) as SocialItem[];
      if (!items.length) return null;
      return (
        <Card title={s.title}>
          <div className="grid grid-cols-4 gap-3">
            {items.map((it) => {
              const n = NETWORKS[it.network];
              const Icon = n.icon;
              return (
                <a
                  key={it.id}
                  href={n.href(it.value)}
                  {...ext}
                  onClick={() => onLink(n.label)}
                  className="group flex flex-col items-center gap-1.5"
                >
                  <span
                    className="grid h-14 w-14 place-items-center transition group-active:scale-95"
                    style={{ background: 'var(--bg)', border: '1px solid color-mix(in srgb, var(--accent) 35%, transparent)', borderRadius: 'var(--radius)', color: 'var(--accent)' }}
                  >
                    <Icon size={22} />
                  </span>
                  <span className="text-xs" style={{ color: 'var(--muted)' }}>
                    {n.label}
                  </span>
                </a>
              );
            })}
          </div>
        </Card>
      );
    }

    case 'buttons': {
      const items = shownItems(s) as ButtonItem[];
      if (!items.length) return null;
      return (
        <Card title={s.title} bare>
          <Items layout={s.layout === 'grid2' ? 'grid2' : 'stack'}>
            {items.map((it) => {
              const Icon = BUTTON_ICONS[it.icon] || LinkIcon;
              return (
                <a
                  key={it.id}
                  href={it.url}
                  {...ext}
                  onClick={() => onLink(it.label || linkName(it.url))}
                  className="flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-medium transition active:scale-[.98]"
                  style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', border: '1px solid color-mix(in srgb, var(--accent) 25%, transparent)' }}
                >
                  <Icon size={16} style={{ color: 'var(--accent)' }} /> {it.label || linkName(it.url)}
                </a>
              );
            })}
          </Items>
        </Card>
      );
    }

    case 'products': {
      const items = shownItems(s) as ProductItem[];
      if (!items.length) return null;
      return (
        <Card title={s.title} bare>
          <Items layout={s.layout}>
            {items.map((it) => (
              <a
                key={it.id}
                href={it.link || undefined}
                {...ext}
                onClick={() => it.link && onLink(it.title)}
                className="block h-full overflow-hidden"
                style={{ background: 'var(--surface)', borderRadius: 'var(--panel)' }}
              >
                {it.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={media(it.imageUrl)} loading="lazy" decoding="async" alt="" className="aspect-[4/3] w-full object-cover" />
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold leading-snug">{it.title}</h3>
                    {it.link && <ArrowUpRight size={16} style={{ color: 'var(--muted)' }} className="shrink-0" />}
                  </div>
                  {it.price && (
                    <p className="mt-1 text-sm font-medium" style={{ color: 'var(--accent)' }}>
                      {it.price}
                    </p>
                  )}
                  {it.description && (
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
                      {it.description}
                    </p>
                  )}
                </div>
              </a>
            ))}
          </Items>
        </Card>
      );
    }

    case 'videos': {
      const items = shownItems(s) as VideoItem[];
      if (!items.length) return null;
      return (
        <Card title={s.title} bare>
          <Items layout={s.layout === 'slider' ? 'slider' : 'stack'}>
            {items.map((it) => {
              const src = embedUrl(it.url);
              return (
                <div key={it.id} className="overflow-hidden" style={{ background: 'var(--surface)', borderRadius: 'var(--panel)' }}>
                  {src ? (
                    <iframe
                      src={src}
                      title={it.title || 'Video'}
                      className="aspect-video w-full"
                      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <a href={it.url} {...ext} onClick={() => onLink(it.title || 'Video')} className="block p-4 text-sm underline">
                      Watch video
                    </a>
                  )}
                  {it.title && <p className="px-4 py-3 text-sm font-medium">{it.title}</p>}
                </div>
              );
            })}
          </Items>
        </Card>
      );
    }

    case 'gallery': {
      const items = shownItems(s) as GalleryItem[];
      if (!items.length) return null;
      return (
        <Card title={s.title} bare>
          <Items layout={s.layout}>
            {items.map((it) => (
              <figure key={it.id} className="overflow-hidden" style={{ borderRadius: 'var(--field)' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={media(it.imageUrl)} loading="lazy" decoding="async" alt={it.caption} className="aspect-square w-full object-cover" />
                {it.caption && (
                  <figcaption className="py-1.5 text-xs" style={{ color: 'var(--muted)' }}>
                    {it.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </Items>
        </Card>
      );
    }

    case 'links': {
      const items = shownItems(s) as LinkItem[];
      if (!items.length) return null;
      return (
        <Card title={s.title}>
          <div className="divide-y" style={{ borderColor: 'color-mix(in srgb, var(--muted) 20%, transparent)' }}>
            {items.map((it) => (
              <a
                key={it.id}
                href={it.url}
                {...ext}
                onClick={() => onLink(it.title || linkName(it.url))}
                className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                style={{ borderColor: 'color-mix(in srgb, var(--muted) 20%, transparent)' }}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center" style={{ background: 'var(--bg)', borderRadius: 'var(--radius)', color: 'var(--accent)' }}>
                  {it.kind === 'file' ? <FileText size={16} /> : <LinkIcon size={16} />}
                </span>
                <span className="min-w-0 flex-1 truncate text-[15px]">{it.title || linkName(it.url)}</span>
                {it.kind === 'file' ? <Download size={16} style={{ color: 'var(--muted)' }} /> : <ArrowUpRight size={16} style={{ color: 'var(--muted)' }} />}
              </a>
            ))}
          </div>
        </Card>
      );
    }

    case 'leadCapture':
      return (
        <Card title={s.title}>
          {s.text && (
            <p className="mb-4 text-sm" style={{ color: 'var(--muted)' }}>
              {s.text}
            </p>
          )}
          <LeadForm profile={profile} mode={mode} />
        </Card>
      );

    case 'contact': {
      const rows = [
        profile.phone && { icon: Phone, label: profile.phone, href: `tel:${profile.phone.replace(/[^\d+]/g, '')}` },
        profile.email && { icon: Mail, label: profile.email, href: `mailto:${profile.email}` },
        profile.website && { icon: Globe, label: profile.website.replace(/^https?:\/\//, ''), href: profile.website },
        profile.address && { icon: MapPin, label: profile.address, href: `https://maps.google.com/?q=${encodeURIComponent(profile.address)}` },
      ].filter(Boolean) as { icon: typeof Phone; label: string; href: string }[];
      if (!rows.length) return null;
      return (
        <Card title={s.title}>
          <div className="space-y-3">
            {rows.map((r) => (
              <a key={r.label} href={r.href} {...ext} onClick={() => onLink(r.label)} className="flex items-start gap-3 text-[15px]">
                <r.icon size={18} className="mt-0.5 shrink-0" style={{ color: 'var(--accent)' }} />
                <span className="break-words">{r.label}</span>
              </a>
            ))}
          </div>
        </Card>
      );
    }
    default:
      return null;
  }
}

function LeadForm({ profile, mode, onDone }: { profile: Profile; mode: Mode; onDone?: () => void }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', note: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode !== 'live') {
      setState('sent');
      return;
    }
    setState('sending');
    try {
      await api.submitLead(profile.slug, form);
      setState('sent');
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send');
      setState('error');
    }
  };

  if (state === 'sent') {
    return (
      <div className="flex items-center gap-3 py-4 text-sm">
        <span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}>
          <Check size={16} />
        </span>
        {mode === 'live' ? 'Sent. Expect to hear back soon.' : 'Preview: visitors see this after sending.'}
      </div>
    );
  }

  const field = 'w-full bg-transparent px-4 py-3 text-base outline-none placeholder:opacity-50';
  const fieldStyle = {
    border: '1px solid color-mix(in srgb, var(--muted) 35%, transparent)',
    borderRadius: 'var(--field)',
    color: 'var(--text)',
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <input required placeholder="Your name" className={field} style={fieldStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <input placeholder="Phone" type="tel" className={field} style={fieldStyle} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      <input placeholder="Email" type="email" className={field} style={fieldStyle} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <textarea placeholder="What would you like to talk about?" rows={2} className={field} style={fieldStyle} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
      {state === 'error' && <p className="text-sm text-red-400">{error}</p>}
      <button
        disabled={state === 'sending' || !form.name || (!form.phone && !form.email)}
        className="w-full px-4 py-3 text-sm font-semibold transition disabled:opacity-50"
        style={{ background: 'var(--accent)', color: 'var(--accent-text)', borderRadius: 'var(--radius)' }}
      >
        {state === 'sending' ? 'Sending…' : 'Send my details'}
      </button>
    </form>
  );
}
