'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import UsernameField from '@/components/UsernameField';
import { api, ApiError, profileUrl, refreshPage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DEFAULT_CARD, LINE_MAX, NAME_MAX, loadCard, readCard, storeCard } from '@/lib/card';
import { applyEdits, draftKey, forget, keep, kept, type KeptDraft } from '@/lib/keep';
import type { Profile, Section } from '@/lib/types';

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

const tabInUrl = (): TabKey =>
  TABS.find((t) => t.key === new URLSearchParams(window.location.search).get('tab'))?.key ?? 'profile';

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
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const latest = useRef<Profile | null>(null);
  latest.current = draft;

  // Tabs and the preview live in the address, so Back steps through them and a
  // reload returns to the same place.
  useEffect(() => {
    const sync = () => {
      setTab(tabInUrl());
      const edit = new URLSearchParams(window.location.search).get('edit');
      if (edit) setOpenSection(edit);
      setMobilePreview(window.location.hash === '#preview');
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  const openTab = (key: TabKey) => {
    if (key !== tab) window.history.pushState(null, '', `/dashboard?tab=${key}`);
    setTab(key);
    window.scrollTo(0, 0);
  };
  /** From the preview: jump straight to the section that needs filling in. */
  const editSection = (s: Section) => {
    const next: TabKey = s.type === 'contact' ? 'profile' : 'sections';
    window.history[mobilePreview ? 'replaceState' : 'pushState'](null, '', `/dashboard?tab=${next}`);
    setMobilePreview(false);
    setOpenSection(s.id);
    setTab(next);
    if (next === 'profile') window.scrollTo(0, 0);
  };
  const openPreview = () => {
    window.history.pushState(null, '', `/dashboard?tab=${tab}#preview`);
    setMobilePreview(true);
  };

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  const userId = user?.id;
  const load = useCallback(async () => {
    if (!userId) return;
    setError('');
    try {
      const { profile } = await api.myProfile();
      if (!profile) {
        setNeedsSlug(true);
        return;
      }
      setNeedsSlug(false);
      refreshPage(profile.slug);
      setSavedJson(JSON.stringify(profile));

      // Bring back anything they hadn't saved.
      const left = kept<KeptDraft>(draftKey(userId));
      let next = left ? applyEdits(profile, left) : profile;
      setRestored(JSON.stringify(next) !== JSON.stringify(profile));

      // Pick up a card designed before signing in, or just now on /design.
      const designed = loadCard();
      const fresh = new URLSearchParams(window.location.search).get('from') === 'design';
      if (designed && (fresh || !next.card)) next = { ...next, card: designed };
      setDraft(next);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setUser(null);
      else setError(e instanceof Error ? e.message : 'Could not load your page');
    }
  }, [userId, setUser]);

  useEffect(() => {
    load();
  }, [load]);

  const dirty = useMemo(() => !!draft && JSON.stringify(draft) !== savedJson, [draft, savedJson]);

  // Every edit is kept on this device until it's saved.
  useEffect(() => {
    if (!userId || !draft || !savedJson) return;
    if (dirty) keep(draftKey(userId), { base: JSON.parse(savedJson), draft });
    else forget(draftKey(userId));
    // The design is in the draft now, so a reload mustn't apply it again.
    if (window.location.search.includes('from=design')) window.history.replaceState(null, '', `/dashboard?tab=${tabInUrl()}`);
  }, [userId, draft, savedJson, dirty]);

  const save = async () => {
    const sent = latest.current;
    if (!sent || state === 'saving') return;
    setState('saving');
    setError('');
    try {
      // Hold the spinner long enough to be seen, so a quick save doesn't just flicker.
      const [{ profile }] = await Promise.all([api.saveProfile(sent), new Promise((done) => setTimeout(done, 500))]);
      refreshPage(profile.slug);
      setSavedJson(JSON.stringify(profile));
      // Keep anything typed while the save was on its way.
      setDraft((now) => (now ? applyEdits(profile, { base: sent, draft: now }) : profile));
      setRestored(false);
      setState('saved');
      setTimeout(() => setState((s) => (s === 'saved' ? 'idle' : s)), 2000);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return setUser(null); // the draft is waiting after sign-in
      setError(e instanceof Error ? e.message : 'Save failed');
      setState('error');
    }
  };

  const discard = () => {
    setDraft(JSON.parse(savedJson));
    setRestored(false);
  };

  const signOut = () => {
    if (!dirty || window.confirm('You have changes you haven’t saved. Sign out and lose them?')) logout();
  };

  if (loading || !user) return <FullscreenLoader />;
  if (needsSlug) return <ClaimHandle onDone={(slug) => { setUser({ ...user, slug }); load(); }} />;
  if (!draft)
    return error ? (
      <div className="grid min-h-[100svh] place-items-center px-6 text-center">
        <div>
          <p className="mb-5">{error}</p>
          <button onClick={load} className="btn-solid">
            Try again
          </button>
        </div>
      </div>
    ) : (
      <FullscreenLoader />
    );

  const current = TABS.find((t) => t.key === tab)!;
  const editable = tab !== 'leads' && tab !== 'insights';
  const saveLabel =
    state === 'saving' ? (
      <>
        <Loader2 size={16} className="animate-spin" /> Saving
      </>
    ) : state === 'saved' && !dirty ? (
      <>
        <Check size={16} /> Saved
      </>
    ) : (
      'Save'
    );

  return (
    <div className="min-h-screen">
      <ProfileFonts />
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-fg/15 bg-ground/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Logo href="/dashboard" />
          <a
            href={profileUrl(draft.slug)}
            target="_blank"
            rel="noreferrer"
            className="ml-auto flex min-h-[44px] items-center gap-1.5 whitespace-nowrap text-sm text-dim hover:text-fg"
          >
            View page <ExternalLink size={14} className="max-[359px]:hidden" />
          </a>
          <div className="flex items-center gap-3">
            <span role="status" className={clsx('hidden text-sm lg:inline', error ? 'text-bad' : 'text-dim')}>
              {error || (dirty ? 'Not saved yet' : '')}
            </span>
            <button onClick={save} disabled={state === 'saving'} className="btn-solid hidden min-w-[112px] lg:inline-flex">
              {saveLabel}
            </button>
            <button onClick={signOut} className="btn-line w-11 px-0" aria-label="Sign out" title="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
        {/* Mobile tabs */}
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-4 pb-2 lg:hidden">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => openTab(t.key)}
              ref={(el) => {
                if (el && tab === t.key) el.parentElement?.scrollTo({ left: el.offsetLeft - 60 });
              }}
              className={clsx('min-h-[44px] shrink-0 rounded-full px-4 text-[15px]', tab === t.key ? 'bg-fg text-ground' : 'text-dim')}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-36 pt-6 sm:px-6 lg:pb-6 lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)_380px]">
        {/* Side nav */}
        <nav className="sticky top-24 hidden h-fit space-y-1 lg:block">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => openTab(t.key)}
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
          {restored && dirty && (
            <div className="panel mb-6 flex items-center justify-between gap-4 py-2 pl-5 pr-2 text-sm">
              <p>We kept the changes you hadn’t saved.</p>
              <button onClick={discard} className="btn px-4 text-dim hover:text-fg">
                Discard
              </button>
            </div>
          )}
          {tab === 'profile' && <ProfileTab profile={draft} onChange={setDraft} />}
          {tab === 'sections' && <SectionsTab profile={draft} onChange={setDraft} open={openSection} setOpen={setOpenSection} />}
          {tab === 'design' && <DesignTab profile={draft} onChange={setDraft} />}
          {tab === 'card' && (
            <CardTab
              slug={draft.slug}
              design={readCard(draft.card) || { ...DEFAULT_CARD, name: draft.name.slice(0, NAME_MAX), line: draft.headline.length <= LINE_MAX ? draft.headline : '' }}
              onChange={(card) => setDraft({ ...draft, card })}
              admin={user.admin}
              onOrder={(card) => {
                storeCard(card);
                router.push('/order');
              }}
            />
          )}
          {tab === 'share' && (
            <ShareTab
              profile={draft}
              onChange={setDraft}
              onSlugChanged={(slug) => {
                refreshPage(user.slug);
                refreshPage(slug);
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
              <PhoneFrame profile={draft} onEdit={editSection} />
              <p className="mt-3 text-center text-xs text-dim">{dirty ? 'Not saved yet' : 'What a tap opens'}</p>
            </div>
          </aside>
        )}
      </div>

      {/* Phone and tablet: Save is always within reach of the thumb */}
      {(editable || dirty) && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-fg/15 bg-ground px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 lg:hidden">
          <p role="status" className={clsx('mb-2 text-center text-sm', error ? 'text-bad' : 'text-dim')}>
            {error || (dirty ? 'Not saved yet' : 'All changes saved')}
          </p>
          <div className="flex gap-3">
            {current.preview && (
              <button onClick={openPreview} className="btn-line h-12 flex-1">
                <Smartphone size={16} /> Preview
              </button>
            )}
            <button onClick={save} disabled={state === 'saving'} className="btn-solid h-12 flex-1">
              {saveLabel}
            </button>
          </div>
        </div>
      )}
      {current.preview && (
        <button onClick={openPreview} className="btn-solid fixed bottom-5 right-5 z-30 hidden shadow-2xl lg:inline-flex xl:hidden">
          <Smartphone size={15} /> Preview
        </button>
      )}

      {state === 'saving' && (
        <div role="status" className="fixed inset-0 z-[70] grid place-items-center bg-ground/85">
          <div className="flex flex-col items-center gap-4">
            <Loader2 size={40} strokeWidth={1.75} className="animate-spin" />
            <p className="text-[15px]">Saving</p>
          </div>
        </div>
      )}
      {mobilePreview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black">
          <button
            onClick={() => window.history.back()}
            aria-label="Close preview"
            className="fixed right-4 top-4 z-[60] grid h-11 w-11 place-items-center rounded-full bg-fg text-ground"
          >
            <X size={18} />
          </button>
          <div className="relative min-h-full">
            <ProfileView profile={draft} mode="preview" onEdit={editSection} />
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
            refreshPage(r.slug);
            onDone(r.slug);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not save that username');
          } finally {
            setBusy(false);
          }
        }}
      >
        <Logo />
        <h1 className="text-3xl font-medium tracking-[-0.04em]">Pick a username</h1>
        <UsernameField value={slug} onChange={setSlug} />
        {error && <p className="text-sm text-bad">{error}</p>}
        <button className="btn-solid w-full" disabled={busy || slug.length < 3}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : 'Create my page'}
        </button>
      </form>
    </div>
  );
}
