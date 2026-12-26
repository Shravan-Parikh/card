import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProfileFonts from '@/components/ProfileFonts';
import ProfileView from '@/components/ProfileView';
import { preload } from 'react-dom';
import { media } from '@/lib/media';
import { loadProfile, warmMedia } from '@/lib/server';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await loadProfile(params.slug);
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
  const profile = await loadProfile(params.slug);
  if (!profile) notFound();
  void warmMedia(profile);
  if (profile.avatarUrl) preload(media(profile.avatarUrl), { as: 'image', fetchPriority: 'high' });
  if (profile.coverUrl) preload(media(profile.coverUrl), { as: 'image', fetchPriority: 'high' });
  // The NFC chip stores ?src=nfc, the printed QR ?src=qr, so stats can tell them apart.
  const source = ['nfc', 'qr'].includes(searchParams.src || '') ? searchParams.src! : 'link';
  return (
    <main className="min-h-screen" style={{ background: profile.theme.bg }}>
      <ProfileFonts />
      <ProfileView profile={profile} source={source} />
    </main>
  );
}
