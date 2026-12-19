'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import {
  BarChart3,
  Check,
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
import SectionsTab from '@/components/editor/SectionsTab';
import { DesignTab, InsightsTab, LeadsTab, ProfileTab, ShareTab } from '@/components/editor/tabs';
import { api, profileUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Profile } from '@/lib/types';

const TABS = [
  { key: 'profile', label: 'Profile', icon: UserIcon, preview: true },
  { key: 'sections', label: 'Sections', icon: Layers, preview: true },
  { key: 'design', label: 'Design', icon: Palette, preview: true },
  { key: 'share', label: 'Card & QR', icon: Share2, preview: true },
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
      setDraft(profile);
      setSavedJson(JSON.stringify(profile));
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
  if (!draft) return error ? <p className="p-10 text-red-400">{error}</p> : <FullscreenLoader />;

  const current = TABS.find((t) => t.key === tab)!;

  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Logo href="/dashboard" />
          <a
            href={profileUrl(draft.slug)}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1 font-mono text-xs text-stone-400 hover:text-gold md:flex"
          >
            {profileUrl(draft.slug).replace(/^https?:\/\//, '')} <ExternalLink size={12} />
          </a>
          <div className="ml-auto flex items-center gap-2">
            {state === 'error' && <span className="hidden text-xs text-red-400 sm:inline">{error}</span>}
            <button onClick={save} disabled={!dirty || state === 'saving'} className="btn-gold min-w-[120px]">
              {state === 'saving' ? (
                <Loader2 size={15} className="animate-spin" />
              ) : state === 'saved' ? (
                <>
                  <Check size={15} /> Live
                </>
              ) : dirty ? (
                'Save & publish'
              ) : (
                'All saved'
              )}
            </button>
            <button onClick={logout} className="btn-ghost px-2.5" aria-label="Sign out" title="Sign out">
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
              className={clsx('shrink-0 rounded-lg px-3 py-1.5 text-xs', tab === t.key ? 'bg-gold text-ink' : 'text-stone-400')}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)_380px]">
        {/* Side nav */}
        <nav className="sticky top-24 hidden h-fit space-y-1 lg:block">
          <p className="mb-3 px-3 text-xs text-stone-500">Hi, {user.name.split(' ')[0] || 'there'}</p>
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={clsx(
                'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition',
                tab === t.key ? 'bg-white/[0.06] text-stone-100' : 'text-stone-400 hover:text-stone-200',
              )}
            >
              <t.icon size={16} className={tab === t.key ? 'text-gold' : ''} /> {t.label}
            </button>
          ))}
        </nav>

        {/* Editor */}
        <main className={clsx('min-w-0', !current.preview && 'xl:col-span-2')}>
          <h1 className="mb-5 font-display text-2xl">{current.label}</h1>
          {tab === 'profile' && <ProfileTab profile={draft} onChange={setDraft} />}
          {tab === 'sections' && <SectionsTab profile={draft} onChange={setDraft} />}
          {tab === 'design' && <DesignTab profile={draft} onChange={setDraft} />}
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
              <p className="mt-3 text-center text-xs text-stone-500">{dirty ? 'Preview of unsaved changes' : 'This is what a tap opens'}</p>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile preview */}
      {current.preview && <button onClick={() => setMobilePreview(true)} className="btn-gold fixed bottom-5 right-5 z-30 shadow-2xl xl:hidden">
        <Smartphone size={15} /> Preview
      </button>}
      {mobilePreview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black">
          <button onClick={() => setMobilePreview(false)} className="fixed right-4 top-4 z-[60] grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur">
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

function PhoneFrame({ profile }: { profile: Profile }) {
  return (
    <div className="mx-auto w-[340px] rounded-[48px] border border-white/10 bg-ink-800 p-3 shadow-[0_40px_120px_-30px_rgba(212,175,55,.25)]">
      <div className="relative h-[700px] overflow-hidden rounded-[38px]" style={{ background: profile.theme.bg }}>
        <div className="absolute left-1/2 top-2 z-20 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
        <div className="no-scrollbar h-full overflow-y-auto">
          <ProfileView profile={profile} mode="preview" />
        </div>
      </div>
    </div>
  );
}

function FullscreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center">
      <Loader2 className="animate-spin text-gold" />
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
        <h1 className="font-display text-2xl">Pick your handle</h1>
        <p className="text-sm text-stone-400">This becomes your card’s link. You can change it later.</p>
        <input className="input" placeholder="your-name" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button className="btn-gold w-full" disabled={busy || slug.length < 3}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : 'Create my page'}
        </button>
      </form>
    </div>
  );
}
