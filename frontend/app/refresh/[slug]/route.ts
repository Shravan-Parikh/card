import { revalidateTag } from 'next/cache';
import { loadProfile, profileTag, warmMedia } from '@/lib/server';

/** Called after an owner saves, so the next tap already has the new page waiting. */
export async function POST(_req: Request, { params }: { params: { slug: string } }) {
  revalidateTag(profileTag(params.slug));
  const profile = await loadProfile(params.slug);
  if (profile) await warmMedia(profile);
  return Response.json({ ok: Boolean(profile) });
}
