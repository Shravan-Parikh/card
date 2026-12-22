import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProfileFonts from '@/components/ProfileFonts';
import ProfileView from '@/components/ProfileView';
import { API_BASE } from '@/lib/api';
import type { Profile } from '@/lib/types';

/** Server-side fetch, so the page arrives fully rendered on a freshly tapped phone. */
async function load(slug: string): Promise<Profile | null> {
  const res = await fetch(`${API_BASE}/public/${encodeURIComponent(slug)}`, { cache: 'no-store' }).catch(() => null);
  if (!res?.ok) return null;
  return (await res.json()).profile as Profile;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await load(params.slug);
  if (!p) return { title: 'Not found · Supremo' };
  const description = [p.headline, p.company].filter(Boolean).join(' · ') || 'Tap to connect';
  return {
    title: `${p.name} · Supremo`,
    description,
    openGraph: { title: p.name, description, images: p.avatarUrl ? [p.avatarUrl] : [] },
  };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { src?: string };
}) {
  const profile = await load(params.slug);
  if (!profile) notFound();
  // The NFC chip stores ?src=nfc, the printed QR ?src=qr, so stats can tell them apart.
  const source = ['nfc', 'qr'].includes(searchParams.src || '') ? searchParams.src! : 'link';
  return (
    <main className="min-h-screen" style={{ background: profile.theme.bg }}>
      <ProfileFonts />
      <ProfileView profile={profile} source={source} />
    </main>
  );
}
