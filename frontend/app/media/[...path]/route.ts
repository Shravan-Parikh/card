import { readMedia } from '@/lib/server';

export async function GET(_req: Request, { params }: { params: { path: string[] } }) {
  const file = await readMedia(params.path.join('/'));
  if (!file) return new Response('Not found', { status: 404 });
  return new Response(file.body, {
    headers: {
      'Content-Type': file.type,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
