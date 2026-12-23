'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  ChevronDown,
  ChevronUp,
  FileText,
  GripVertical,
  Image as ImageIcon,
  Images,
  Link2,
  Loader2,
  MousePointerClick,
  Package,
  Phone,
  Plus,
  Share2,
  Trash2,
  Type,
  UserPlus,
  Video,
} from 'lucide-react';
import { NETWORKS, NETWORK_KEYS } from '@/lib/networks';
import { BUTTON_ICONS } from '@/components/ProfileView';
import { ADD_PROMPT, isEmpty, shownItems } from '@/lib/sections';
import type {
  AnyItem,
  ButtonItem,
  GalleryItem,
  Layout,
  LinkItem,
  ProductItem,
  Profile,
  Section,
  SectionType,
  SocialItem,
  VideoItem,
} from '@/lib/types';
import { Field, ImageField, Segmented, TextArea, TextInput, Toggle, useUpload } from './ui';

const META: Record<SectionType, { label: string; icon: typeof Type; hint: string; layouts?: Layout[] }> = {
  about: { label: 'About', icon: Type, hint: 'A short bio in your own words' },
  banner: { label: 'Banner', icon: ImageIcon, hint: 'A wide image with an optional line and link' },
  social: { label: 'Social links', icon: Share2, hint: '18 networks, shown as an icon grid' },
  products: { label: 'Products', icon: Package, hint: 'Services, catalogue or pricing', layouts: ['stack', 'slider', 'grid2'] },
  videos: { label: 'Videos', icon: Video, hint: 'YouTube or Vimeo links, played inline', layouts: ['stack', 'slider'] },
  gallery: { label: 'Photo gallery', icon: Images, hint: 'Portfolio or work photos', layouts: ['stack', 'slider', 'grid2', 'grid3', 'grid4'] },
  links: { label: 'Links & files', icon: Link2, hint: 'Any URL, or upload a PDF' },
  buttons: { label: 'Card buttons', icon: MousePointerClick, hint: 'Big call-to-action buttons', layouts: ['stack', 'grid2'] },
  leadCapture: { label: 'Lead capture', icon: UserPlus, hint: 'Visitors leave their details for you' },
  contact: { label: 'Contact', icon: Phone, hint: 'Phone, email, website, address from Profile' },
};

const LAYOUT_LABEL: Record<Layout, string> = { stack: 'Stacked', slider: 'Slider', grid2: '2 grid', grid3: '3 grid', grid4: '4 grid' };

const rid = () => Math.random().toString(36).slice(2, 10);

const NEW_ITEM: Record<string, () => AnyItem> = {
  social: () => ({ id: rid(), network: 'instagram', value: '' }),
  products: () => ({ id: rid(), title: '', price: '', description: '', imageUrl: '', link: '' }),
  videos: () => ({ id: rid(), title: '', url: '' }),
  gallery: () => ({ id: rid(), imageUrl: '', caption: '' }),
  links: () => ({ id: rid(), title: '', url: '', kind: 'link' }),
  buttons: () => ({ id: rid(), label: '', url: '', icon: 'link' }),
};

export default function SectionsTab({
  profile,
  onChange,
  open,
  setOpen,
}: {
  profile: Profile;
  onChange: (p: Profile) => void;
  /** The section being edited, held by the dashboard so the preview can open one. */
  open: string | null;
  setOpen: (id: string | null) => void;
}) {
  useEffect(() => {
    if (open) document.getElementById(`section-${open}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [open]);

  const dragFrom = useRef<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  const setSections = (sections: Section[]) => onChange({ ...profile, sections });
  const update = (id: string, patch: Partial<Section>) =>
    setSections(profile.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  /** Turning on an empty section opens it with a first item ready, so it never looks broken. */
  const toggle = (s: Section, on: boolean) => {
    const empty = isEmpty(s, profile);
    const blank = on && empty && !s.items.length && NEW_ITEM[s.type];
    update(s.id, { enabled: on, ...(blank ? { items: [blank()] } : {}) });
    if (on && empty) setOpen(s.id);
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= profile.sections.length || from === to) return;
    const next = [...profile.sections];
    const [s] = next.splice(from, 1);
    next.splice(to, 0, s);
    setSections(next);
  };

  return (
    <div className="space-y-2">
      <p className="mb-4 text-sm text-dim">
        Turn a section on and fill it in. Empty ones stay hidden from visitors.
      </p>
      {profile.sections.map((s, i) => {
        const meta = META[s.type];
        const Icon = meta.icon;
        const isOpen = open === s.id;
        return (
          <div
            key={s.id}
            id={`section-${s.id}`}
            draggable
            onDragStart={() => (dragFrom.current = i)}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(i);
            }}
            onDragLeave={() => setDragOver(null)}
            onDrop={() => {
              if (dragFrom.current !== null) move(dragFrom.current, i);
              dragFrom.current = null;
              setDragOver(null);
            }}
            className={clsx('panel scroll-mt-32 transition lg:scroll-mt-24', dragOver === i && 'border-fg/60', !s.enabled && 'opacity-70')}
          >
            <div className="flex items-center gap-3 p-3">
              <GripVertical size={16} className="shrink-0 cursor-grab text-dim" />
              <span className={clsx('grid h-9 w-9 shrink-0 place-items-center rounded-lg', s.enabled ? 'bg-fg text-ground' : 'bg-fg/[0.05] text-dim')}>
                <Icon size={16} />
              </span>
              <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(isOpen ? null : s.id)}>
                <p className="truncate text-sm font-medium">{s.title || meta.label}</p>
                {s.enabled && isEmpty(s, profile) ? (
                  <p className="truncate text-sm font-medium underline underline-offset-4">{ADD_PROMPT[s.type]}</p>
                ) : (
                  <p className="truncate text-sm text-dim">
                    {!s.enabled ? 'Off' : shownItems(s).length ? `${shownItems(s).length} added` : 'On your page'}
                  </p>
                )}
              </button>
              <div className="flex items-center gap-1 text-dim">
                <button onClick={() => move(i, i - 1)} className="p-1 hover:text-fg" aria-label="Move up">
                  <ChevronUp size={16} />
                </button>
                <button onClick={() => move(i, i + 1)} className="p-1 hover:text-fg" aria-label="Move down">
                  <ChevronDown size={16} />
                </button>
              </div>
              <Toggle on={s.enabled} onChange={(v) => toggle(s, v)} label={`Show ${meta.label}`} />
            </div>
            {isOpen && (
              <div className="space-y-4 border-t border-fg/15 p-4">
                <p className="text-xs text-dim">{meta.hint}</p>
                <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
                  <Field label="Section title">
                    <TextInput value={s.title} onChange={(v) => update(s.id, { title: v })} placeholder={meta.label} />
                  </Field>
                  {meta.layouts && (
                    <Field label="Layout">
                      <Segmented
                        value={s.layout}
                        options={meta.layouts.map((l) => ({ value: l, label: LAYOUT_LABEL[l] }))}
                        onChange={(v) => update(s.id, { layout: v })}
                      />
                    </Field>
                  )}
                </div>
                <SectionBody section={s} update={(patch) => update(s.id, patch)} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function SectionBody({ section: s, update }: { section: Section; update: (p: Partial<Section>) => void }) {
  if (s.type === 'about') {
    return (
      <Field label="Bio">
        <TextArea rows={5} value={s.text || ''} onChange={(v) => update({ text: v })} placeholder="Who you are, what you do, who you help." />
      </Field>
    );
  }
  if (s.type === 'leadCapture') {
    return (
      <Field label="Line above the form">
        <TextInput value={s.text || ''} onChange={(v) => update({ text: v })} />
      </Field>
    );
  }
  if (s.type === 'contact') {
    return <p className="text-sm text-dim">Shows the phone, email, website and address from the Profile tab.</p>;
  }
  if (s.type === 'banner') {
    return (
      <div className="space-y-4">
        <ImageField value={s.imageUrl || ''} onChange={(url) => update({ imageUrl: url })} kind="banner" />
        <Field label="Text on the banner">
          <TextInput value={s.text || ''} onChange={(v) => update({ text: v })} placeholder="New: book a free 15-minute call" />
        </Field>
        <Field label="Opens (optional)">
          <TextInput value={s.link || ''} onChange={(v) => update({ link: v })} placeholder="https://" />
        </Field>
      </div>
    );
  }
  return <ItemList section={s} update={update} />;
}

function ItemList({ section: s, update }: { section: Section; update: (p: Partial<Section>) => void }) {
  const setItem = (id: string, patch: Partial<AnyItem>) =>
    update({ items: s.items.map((it) => (it.id === id ? ({ ...it, ...patch } as AnyItem) : it)) });
  const remove = (id: string) => update({ items: s.items.filter((it) => it.id !== id) });
  const add = () => update({ items: [...s.items, NEW_ITEM[s.type]()] });

  return (
    <div className="space-y-3">
      {s.items.map((it) => (
        <div key={it.id} className="relative rounded-xl border border-fg/15 bg-fg/[0.05] p-3 pr-10">
          <button onClick={() => remove(it.id)} className="absolute right-3 top-3 text-dim hover:text-bad" aria-label="Remove">
            <Trash2 size={15} />
          </button>
          <ItemEditor type={s.type} item={it} set={(p) => setItem(it.id, p)} />
        </div>
      ))}
      <button onClick={add} className="btn-line w-full border-dashed">
        <Plus size={15} /> Add {s.type === 'social' ? 'a network' : s.type === 'gallery' ? 'a photo' : 'item'}
      </button>
    </div>
  );
}

function ItemEditor({ type, item, set }: { type: SectionType; item: AnyItem; set: (p: Partial<AnyItem>) => void }) {
  switch (type) {
    case 'social': {
      const it = item as SocialItem;
      return (
        <div className="grid gap-2 sm:grid-cols-[150px_1fr]">
          <select className="input" value={it.network} onChange={(e) => set({ network: e.target.value })}>
            {NETWORK_KEYS.map((k) => (
              <option key={k} value={k} className="bg-panel">
                {NETWORKS[k].label}
              </option>
            ))}
          </select>
          <TextInput value={it.value} onChange={(v) => set({ value: v })} placeholder={NETWORKS[it.network]?.placeholder} />
        </div>
      );
    }
    case 'products': {
      const it = item as ProductItem;
      return (
        <div className="flex gap-3">
          <ImageField value={it.imageUrl} onChange={(url) => set({ imageUrl: url })} kind="product" shape="square" maxSide={1000} />
          <div className="grid flex-1 gap-2">
            <div className="grid grid-cols-[1fr_120px] gap-2">
              <TextInput value={it.title} onChange={(v) => set({ title: v })} placeholder="Title" />
              <TextInput value={it.price} onChange={(v) => set({ price: v })} placeholder="₹ Price" />
            </div>
            <TextInput value={it.description} onChange={(v) => set({ description: v })} placeholder="Short description" />
            <TextInput value={it.link} onChange={(v) => set({ link: v })} placeholder="Link (optional)" />
          </div>
        </div>
      );
    }
    case 'videos': {
      const it = item as VideoItem;
      return (
        <div className="grid gap-2">
          <TextInput value={it.url} onChange={(v) => set({ url: v })} placeholder="YouTube or Vimeo link" />
          <TextInput value={it.title} onChange={(v) => set({ title: v })} placeholder="Caption (optional)" />
        </div>
      );
    }
    case 'gallery': {
      const it = item as GalleryItem;
      return (
        <div className="flex items-center gap-3">
          <ImageField value={it.imageUrl} onChange={(url) => set({ imageUrl: url })} kind="gallery" shape="square" maxSide={1400} />
          <TextInput value={it.caption} onChange={(v) => set({ caption: v })} placeholder="Caption (optional)" />
        </div>
      );
    }
    case 'links':
      return <LinkEditor item={item as LinkItem} set={set} />;
    case 'buttons': {
      const it = item as ButtonItem;
      return (
        <div className="grid gap-2">
          <div className="grid grid-cols-[1fr_130px] gap-2">
            <TextInput value={it.label} onChange={(v) => set({ label: v })} placeholder="Book a call" />
            <select className="input" value={it.icon} onChange={(e) => set({ icon: e.target.value })}>
              {Object.keys(BUTTON_ICONS).map((k) => (
                <option key={k} value={k} className="bg-panel">
                  {k}
                </option>
              ))}
            </select>
          </div>
          <TextInput value={it.url} onChange={(v) => set({ url: v })} placeholder="https://, upi://, tel: or mailto:" />
        </div>
      );
    }
    default:
      return null;
  }
}

function LinkEditor({ item: it, set }: { item: LinkItem; set: (p: Partial<LinkItem>) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const { upload, busy, error } = useUpload();
  return (
    <div className="grid gap-2">
      <TextInput value={it.title} onChange={(v) => set({ title: v })} placeholder="Title" />
      <div className="flex gap-2">
        <TextInput value={it.url} onChange={(v) => set({ url: v, kind: 'link' })} placeholder="https://" className="flex-1" />
        <button type="button" className="btn-line shrink-0" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : <FileText size={15} />} PDF
        </button>
      </div>
      {it.kind === 'file' && <p className="text-xs text-fg">Uploaded file. Visitors can download it.</p>}
      {error && <p className="text-xs text-bad">{error}</p>}
      <input
        ref={input}
        type="file"
        accept="application/pdf,image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const url = await upload(f, 'file');
          if (url) set({ url, kind: 'file', title: it.title || f.name.replace(/\.[^.]+$/, '') });
        }}
      />
    </div>
  );
}
