'use client';

import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, Eye, MousePointerClick, Nfc, QrCode, Trash2, UserPlus, Users } from 'lucide-react';
import { api, profileUrl } from '@/lib/api';
import { FONTS, PRESETS, SHAPES, applyPreset } from '@/lib/themes';
import type { ButtonShape, FontKey, Lead, Profile, Stats, Theme } from '@/lib/types';
import { Field, ImageField, Segmented, TextInput, Toggle } from './ui';

type Props = { profile: Profile; onChange: (p: Profile) => void };

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

export function ProfileTab({ profile: p, onChange }: Props) {
  const set = (patch: Partial<Profile>) => onChange({ ...p, ...patch });
  return (
    <div className="space-y-6">
      <div className="panel space-y-4 p-5">
        <Field label="Cover image">
          <ImageField value={p.coverUrl} onChange={(url) => set({ coverUrl: url })} kind="cover" />
        </Field>
        <Field label="Profile photo">
          <ImageField value={p.avatarUrl} onChange={(url) => set({ avatarUrl: url })} kind="avatar" shape="round" maxSide={600} />
        </Field>
      </div>
      <div className="panel grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Name">
          <TextInput value={p.name} onChange={(v) => set({ name: v })} placeholder="Adv. Aarav Mehta" />
        </Field>
        <Field label="Headline">
          <TextInput value={p.headline} onChange={(v) => set({ headline: v })} placeholder="Advocate, Corporate Law" />
        </Field>
        <Field label="Company">
          <TextInput value={p.company} onChange={(v) => set({ company: v })} />
        </Field>
        <Field label="City">
          <TextInput value={p.location} onChange={(v) => set({ location: v })} />
        </Field>
      </div>
      <div className="panel grid gap-4 p-5 sm:grid-cols-2">
        <p className="text-xs text-stone-500 sm:col-span-2">Used by Save contact and the Contact section.</p>
        <Field label="Phone">
          <TextInput value={p.phone} onChange={(v) => set({ phone: v })} type="tel" placeholder="+91 98765 43210" />
        </Field>
        <Field label="Email">
          <TextInput value={p.email} onChange={(v) => set({ email: v })} type="email" />
        </Field>
        <Field label="Website">
          <TextInput value={p.website} onChange={(v) => set({ website: v })} placeholder="https://" />
        </Field>
        <Field label="Address">
          <TextInput value={p.address} onChange={(v) => set({ address: v })} />
        </Field>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Design
// ---------------------------------------------------------------------------

const COLOR_FIELDS: { key: keyof Theme; label: string }[] = [
  { key: 'bg', label: 'Background' },
  { key: 'surface', label: 'Cards' },
  { key: 'text', label: 'Text' },
  { key: 'muted', label: 'Muted text' },
  { key: 'accent', label: 'Accent' },
  { key: 'accentText', label: 'On accent' },
];

export function DesignTab({ profile: p, onChange }: Props) {
  const t = p.theme;
  const setTheme = (patch: Partial<Theme>) => onChange({ ...p, theme: { ...t, ...patch } });
  return (
    <div className="space-y-6">
      <section className="panel p-5">
        <h3 className="mb-3 text-sm font-medium">Presets</h3>
        <div className="grid grid-cols-3 gap-3">
          {Object.entries(PRESETS).map(([key, pr]) => (
            <button
              key={key}
              onClick={() => onChange({ ...p, theme: applyPreset(t, key) })}
              className={clsx('overflow-hidden rounded-xl border text-left transition', t.preset === key ? 'border-gold' : 'border-white/10 hover:border-white/25')}
            >
              <div className="flex h-14 items-end gap-1.5 p-2.5" style={{ background: pr.bg }}>
                <span className="h-6 flex-1 rounded-md" style={{ background: pr.surface }} />
                <span className="h-6 w-6 rounded-full" style={{ background: pr.accent }} />
              </div>
              <p className="px-2.5 py-2 text-xs">{pr.label}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="panel p-5">
        <h3 className="mb-3 text-sm font-medium">Colours</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {COLOR_FIELDS.map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 rounded-xl border border-white/10 p-2">
              <input
                type="color"
                value={t[key] as string}
                onChange={(e) => setTheme({ [key]: e.target.value, preset: 'custom' })}
                className="h-8 w-8 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
              />
              <span className="min-w-0">
                <span className="block text-xs text-stone-400">{label}</span>
                <input
                  className="w-full bg-transparent font-mono text-xs uppercase outline-none"
                  value={t[key] as string}
                  onChange={(e) => /^#[0-9a-f]{0,6}$/i.test(e.target.value) && setTheme({ [key]: e.target.value, preset: 'custom' })}
                />
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="panel space-y-5 p-5">
        <Field label="Font">
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(FONTS) as FontKey[]).map((f) => (
              <button
                key={f}
                onClick={() => setTheme({ font: f })}
                className={clsx('rounded-xl border px-3 py-3 text-left transition', t.font === f ? 'border-gold bg-gold/10' : 'border-white/10 hover:border-white/25')}
                style={{ fontFamily: FONTS[f].css }}
              >
                <span className="block text-lg leading-none">Aa</span>
                <span className="mt-1 block text-[11px] text-stone-400">{FONTS[f].label}</span>
              </button>
            ))}
          </div>
        </Field>
        <Field label="Button shape">
          <Segmented
            value={t.buttonShape}
            options={(Object.keys(SHAPES) as ButtonShape[]).map((s) => ({ value: s, label: SHAPES[s].label }))}
            onChange={(v) => setTheme({ buttonShape: v })}
          />
        </Field>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Share: link, NFC URL, QR, handle, publish
// ---------------------------------------------------------------------------

function CopyRow({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Nfc }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <Icon size={18} className="shrink-0 text-gold" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-stone-500">{label}</p>
        <p className="truncate font-mono text-sm">{value}</p>
      </div>
      <button
        className="btn-ghost px-3 py-1.5"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
      </button>
    </div>
  );
}

export function ShareTab({
  profile: p,
  onChange,
  onSlugChanged,
}: Props & { onSlugChanged: (slug: string) => void }) {
  const url = profileUrl(p.slug);
  const nfcUrl = `${url}?src=nfc`;
  const qrUrl = `${url}?src=qr`;
  const [qr, setQr] = useState('');
  const [slug, setSlug] = useState(p.slug);
  const [slugMsg, setSlugMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(qrUrl, { width: 720, margin: 2, color: { dark: '#0b0b0c', light: '#ffffff' } }).then(setQr);
  }, [qrUrl]);

  const downloadSvg = async () => {
    const svg = await QRCode.toString(qrUrl, { type: 'svg', margin: 2 });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    a.download = `${p.slug}-qr.svg`;
    a.click();
  };

  const changeSlug = async () => {
    setSaving(true);
    setSlugMsg(null);
    try {
      const r = await api.setSlug(slug);
      onSlugChanged(r.slug);
      setSlugMsg({ ok: true, text: 'Handle updated. Re-write your card with the new link.' });
    } catch (e) {
      setSlugMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not change handle' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="panel flex items-center justify-between gap-4 p-5">
        <div>
          <h3 className="text-sm font-medium">Page is {p.published ? 'live' : 'hidden'}</h3>
          <p className="text-xs text-stone-500">When hidden, a tap shows “No card lives here”. Save to apply.</p>
        </div>
        <Toggle on={p.published} onChange={(v) => onChange({ ...p, published: v })} label="Published" />
      </section>

      <section className="panel space-y-3 p-5">
        <CopyRow label="Your page" value={url} icon={ExternalLink} />
        <CopyRow label="Write this to the NFC chip" value={nfcUrl} icon={Nfc} />
        <p className="text-xs text-stone-500">
          The chip only stores this link, so you can change everything on your page without re-writing the card. Taps from
          the chip and scans of the QR are counted separately in Insights.
        </p>
      </section>

      <section className="panel flex flex-col items-center gap-4 p-5 sm:flex-row sm:items-start">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt="QR code" className="h-44 w-44 rounded-xl bg-white" />
        ) : (
          <div className="h-44 w-44 animate-pulse rounded-xl bg-white/10" />
        )}
        <div className="flex-1 space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <QrCode size={16} className="text-gold" /> QR for the back of the card
          </h3>
          <p className="text-xs text-stone-500">For phones without NFC, print it on the card, a standee, or your email signature.</p>
          <div className="flex flex-wrap gap-2">
            <a href={qr} download={`${p.slug}-qr.png`} className="btn-gold">
              <Download size={14} /> PNG
            </a>
            <button onClick={downloadSvg} className="btn-ghost">
              <Download size={14} /> SVG (print)
            </button>
          </div>
        </div>
      </section>

      <section className="panel space-y-3 p-5">
        <Field label="Handle" hint="3–30 lowercase letters, numbers or dashes.">
          <div className="flex gap-2">
            <div className="flex flex-1 items-center rounded-xl border border-white/10 bg-white/[0.04] pl-3.5 text-sm">
              <span className="text-stone-500">{url.replace(/\/[^/]*$/, '/')}</span>
              <input className="w-full bg-transparent py-2.5 pr-3 outline-none" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} />
            </div>
            <button className="btn-ghost" disabled={saving || slug === p.slug} onClick={changeSlug}>
              Change
            </button>
          </div>
        </Field>
        {slugMsg && <p className={clsx('text-xs', slugMsg.ok ? 'text-emerald-400' : 'text-red-400')}>{slugMsg.text}</p>}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function LeadsTab() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.leads().then((r) => setLeads(r.leads)).catch((e) => setError(e.message));
  }, []);

  const exportCsv = () => {
    const rows = [['Name', 'Phone', 'Email', 'Note', 'Date'], ...(leads || []).map((l) => [l.name, l.phone, l.email, l.note, l.createdAt])];
    const csv = rows.map((r) => r.map((c) => `"${String(c || '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'card-leads.csv';
    a.click();
  };

  const remove = async (id: string) => {
    await api.deleteLead(id);
    setLeads((ls) => ls?.filter((l) => l.id !== id) || null);
  };

  if (error) return <p className="text-sm text-red-400">{error}</p>;
  if (!leads) return <div className="h-40 animate-pulse rounded-2xl bg-white/5" />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-stone-400">
          {leads.length} {leads.length === 1 ? 'person has' : 'people have'} shared their details through Connect.
        </p>
        <button className="btn-ghost" onClick={exportCsv} disabled={!leads.length}>
          <Download size={14} /> CSV
        </button>
      </div>
      {!leads.length ? (
        <div className="panel grid place-items-center gap-2 p-10 text-center">
          <Users className="text-stone-600" />
          <p className="text-sm text-stone-400">No leads yet. When someone taps Connect on your page, they appear here.</p>
        </div>
      ) : (
        <div className="panel divide-y divide-white/[0.06]">
          {leads.map((l) => (
            <div key={l.id} className="flex items-start gap-3 p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold/15 text-sm font-semibold text-gold">
                {l.name[0]?.toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-medium">{l.name}</p>
                  <p className="shrink-0 text-xs text-stone-500">{fmt(l.createdAt)}</p>
                </div>
                <p className="text-sm text-stone-400">
                  {l.phone && (
                    <a href={`tel:${l.phone}`} className="hover:text-gold">
                      {l.phone}
                    </a>
                  )}
                  {l.phone && l.email && ' · '}
                  {l.email && (
                    <a href={`mailto:${l.email}`} className="hover:text-gold">
                      {l.email}
                    </a>
                  )}
                </p>
                {l.note && <p className="mt-1 text-sm text-stone-300">{l.note}</p>}
              </div>
              <button onClick={() => remove(l.id)} className="text-stone-600 hover:text-red-400" aria-label="Delete lead">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Insights
// ---------------------------------------------------------------------------

export function InsightsTab() {
  const [days, setDays] = useState<'7' | '30' | '90'>('30');
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setStats(null);
    api.stats(Number(days)).then(setStats).catch((e) => setError(e.message));
  }, [days]);

  const max = useMemo(() => Math.max(1, ...(stats?.series.map((s) => s.view) || [1])), [stats]);

  if (error) return <p className="text-sm text-red-400">{error}</p>;

  const tiles = stats
    ? [
        { label: 'Page views', value: stats.totals.view, icon: Eye },
        { label: 'Link clicks', value: stats.totals.click, icon: MousePointerClick },
        { label: 'Contacts saved', value: stats.totals.save, icon: UserPlus },
        { label: 'Leads', value: stats.totals.lead, icon: Users },
      ]
    : [];
  const srcTotal = stats ? stats.sources.nfc + stats.sources.qr + stats.sources.link || 1 : 1;

  return (
    <div className="space-y-6">
      <Segmented value={days} onChange={setDays} options={[{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }]} />
      {!stats ? (
        <div className="h-64 animate-pulse rounded-2xl bg-white/5" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tiles.map((t) => (
              <div key={t.label} className="panel p-4">
                <t.icon size={16} className="text-gold" />
                <p className="mt-3 text-2xl font-semibold tabular-nums">{t.value}</p>
                <p className="text-xs text-stone-500">{t.label}</p>
              </div>
            ))}
          </div>

          <section className="panel p-5">
            <h3 className="mb-4 text-sm font-medium">Views per day</h3>
            <div className="flex h-36 items-end gap-[3px]">
              {stats.series.map((s) => (
                <div key={s.day} className="group relative flex-1">
                  <div className="w-full rounded-t bg-gold/80 transition group-hover:bg-gold" style={{ height: `${(s.view / max) * 130 + 2}px` }} />
                  <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink-700 px-2 py-0.5 text-[10px] group-hover:block">
                    {s.day.slice(5)} · {s.view}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="panel p-5">
              <h3 className="mb-4 text-sm font-medium">How people arrive</h3>
              {(
                [
                  ['nfc', 'Card tap (NFC)'],
                  ['qr', 'QR scan'],
                  ['link', 'Shared link'],
                ] as const
              ).map(([k, label]) => (
                <div key={k} className="mb-3">
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-stone-400">{label}</span>
                    <span className="tabular-nums">{stats.sources[k]}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/5">
                    <div className="h-2 rounded-full bg-gold" style={{ width: `${(stats.sources[k] / srcTotal) * 100}%` }} />
                  </div>
                </div>
              ))}
            </section>
            <section className="panel p-5">
              <h3 className="mb-4 text-sm font-medium">Top links</h3>
              {!stats.topLinks.length ? (
                <p className="text-sm text-stone-500">No clicks yet.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {stats.topLinks.map((l) => (
                    <li key={l.target} className="flex justify-between gap-2">
                      <span className="truncate text-stone-300">{l.target}</span>
                      <span className="tabular-nums text-stone-500">{l.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
