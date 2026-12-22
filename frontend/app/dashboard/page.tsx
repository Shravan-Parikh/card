'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import {
  BarChart3,
  Check,
  CreditCard,
  ExternalLink,
  Layers,
  Loader2,
  LogOut,
  Palette,
  Share2,
  Smartphone,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import Logo from '@/components/Logo';
import ProfileView from '@/components/ProfileView';
import CardTab from '@/components/editor/CardTab';
import PhoneFrame from '@/components/PhoneFrame';
import ProfileFonts from '@/components/ProfileFonts';
import SectionsTab from '@/components/editor/SectionsTab';
import { DesignTab, InsightsTab, LeadsTab, ProfileTab, ShareTab } from '@/components/editor/tabs';
import { api, profileUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DEFAULT_CARD, loadCard } from '@/lib/card';
import type { Profile } from '@/lib/types';

const TABS = [
  { key: 'profile', label: 'Profile', icon: UserIcon, preview: true },
  { key: 'sections', label: 'Sections', icon: Layers, preview: true },
  { key: 'design', label: 'Design', icon: Palette, preview: true },
  { key: 'card', label: 'Card', icon: CreditCard, preview: false },
  { key: 'share', label: 'Link & QR', icon: Share2, preview: true },
  { key: 'leads', label: 'Leads', icon: Users, preview: false },
  { key: 'insights', label: 'Insights', icon: BarChart3, preview: false },
] as const;
type TabKey = (typeof TABS)[number]['key'];

export default function Dashboard() {
  const { user, loading, logout, setUser } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>('profile');
  const [draft, setDraft] = useState<Profile | null>(null);
  const [savedJson, setSavedJson] = useState('');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState('');
  const [mobilePreview, setMobilePreview] = useState(false);
  const [needsSlug, setNeedsSlug] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  const load = useCallback(async () => {
    try {
      const { profile } = await api.myProfile();
      if (!profile) {
        setNeedsSlug(true);
        return;
      }
      setNeedsSlug(false);
      setSavedJson(JSON.stringify(profile));
      // Pick up a card designed before signing in, or just now on /design.
      const q = new URLSearchParams(window.location.search);
      const designed = loadCard();
      const card = designed && (!profile.card || q.get('from') === 'design') ? designed : profile.card;
      setDraft(card ? { ...profile, card } : profile);
      const wanted = TABS.find((t) => t.key === q.get('tab'));
      if (wanted) setTab(wanted.key);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load your page');
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  const dirty = useMemo(() => !!draft && JSON.stringify(draft) !== savedJson, [draft, savedJson]);

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const save = async () => {
    if (!draft) return;
    setState('saving');
    try {
      const { profile } = await api.saveProfile(draft);
      setDraft(profile);
      setSavedJson(JSON.stringify(profile));
      setState('saved');
      setTimeout(() => setState('idle'), 1800);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
      setState('error');
    }
  };

  if (loading || !user) return <FullscreenLoader />;
  if (needsSlug) return <ClaimHandle onDone={(slug) => { setUser({ ...user, slug }); load(); }} />;
  if (!draft) return error ? <p className="p-10 text-bad">{error}</p> : <FullscreenLoader />;

  const current = TABS.find((t) => t.key === tab)!;

  return (
    <div className="min-h-screen">
      <ProfileFonts />
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-fg/15 bg-ground/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Logo href="/dashboard" />
          <a
            href={profileUrl(draft.slug)}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 text-sm text-dim hover:text-fg md:flex"
          >
            {profileUrl(draft.slug).replace(/^https?:\/\//, '')} <ExternalLink size={12} />
          </a>
          <div className="ml-auto flex items-center gap-2">
            {state === 'error' && <span className="hidden text-xs text-bad sm:inline">{error}</span>}
            <button onClick={save} disabled={!dirty || state === 'saving'} className="btn-solid min-w-[104px]">
              {state === 'saving' ? (
                <Loader2 size={15} className="animate-spin" />
              ) : state === 'saved' ? (
                <>
                  <Check size={15} /> Saved
                </>
              ) : dirty ? (
                'Save'
              ) : (
                'Saved'
              )}
            </button>
            <button onClick={logout} className="btn-line px-2.5" aria-label="Sign out" title="Sign out">
              <LogOut size={15} />
            </button>
          </div>
        </div>
        {/* Mobile tabs */}
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-4 pb-2 lg:hidden">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={clsx('shrink-0 rounded-full px-4 py-2 text-sm', tab === t.key ? 'bg-fg text-ground' : 'text-dim')}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)_380px]">
        {/* Side nav */}
        <nav className="sticky top-24 hidden h-fit space-y-1 lg:block">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={clsx(
                'flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-[15px] transition-colors',
                tab === t.key ? 'bg-fg text-ground' : 'text-dim hover:text-fg',
              )}
            >
              <t.icon size={16} /> {t.label}
            </button>
          ))}
        </nav>

        {/* Editor */}
        <main className={clsx('min-w-0', !current.preview && 'xl:col-span-2')}>
          <h1 className="mb-6 text-3xl font-medium tracking-[-0.04em]">{current.label}</h1>
          {tab === 'profile' && <ProfileTab profile={draft} onChange={setDraft} />}
          {tab === 'sections' && <SectionsTab profile={draft} onChange={setDraft} />}
          {tab === 'design' && <DesignTab profile={draft} onChange={setDraft} />}
          {tab === 'card' && (
            <CardTab
              slug={draft.slug}
              design={draft.card || { ...DEFAULT_CARD, name: draft.name.slice(0, 32) }}
              onChange={(card) => setDraft({ ...draft, card })}
            />
          )}
          {tab === 'share' && (
            <ShareTab
              profile={draft}
              onChange={setDraft}
              onSlugChanged={(slug) => {
                setDraft({ ...draft, slug });
                setSavedJson(JSON.stringify({ ...JSON.parse(savedJson), slug }));
                setUser({ ...user, slug });
              }}
            />
          )}
          {tab === 'leads' && <LeadsTab />}
          {tab === 'insights' && <InsightsTab />}
        </main>

        {/* Live preview */}
        {current.preview && (
          <aside className="hidden xl:block">
            <div className="sticky top-24">
              <PhoneFrame profile={draft} />
              <p className="mt-3 text-center text-xs text-dim">{dirty ? 'Not saved yet' : 'What a tap opens'}</p>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile preview */}
      {current.preview && <button onClick={() => setMobilePreview(true)} className="btn-solid fixed bottom-5 right-5 z-30 shadow-2xl xl:hidden">
        <Smartphone size={15} /> Preview
      </button>}
      {mobilePreview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black">
          <button onClick={() => setMobilePreview(false)} className="fixed right-4 top-4 z-[60] grid h-10 w-10 place-items-center rounded-full bg-fg/20 backdrop-blur">
            <X size={18} />
          </button>
          <div className="relative min-h-full">
            <ProfileView profile={draft} mode="preview" />
          </div>
        </div>
      )}
    </div>
  );
}

function FullscreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center">
      <Loader2 className="animate-spin text-fg" />
    </div>
  );
}

function ClaimHandle({ onDone }: { onDone: (slug: string) => void }) {
  const [slug, setSlug] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <form
        className="panel w-full max-w-md space-y-4 p-8"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          try {
            const r = await api.setSlug(slug);
            onDone(r.slug);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not claim handle');
          } finally {
            setBusy(false);
          }
        }}
      >
        <Logo />
        <h1 className="text-3xl font-medium tracking-[-0.04em]">Pick your link</h1>
        <p className="text-sm text-dim">This becomes your card’s link.</p>
        <input className="input" placeholder="your-name" aria-label="Your link" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} />
        {error && <p className="text-sm text-bad">{error}</p>}
        <button className="btn-solid w-full" disabled={busy || slug.length < 3}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : 'Create my page'}
        </button>
      </form>
    </div>
  );
}
