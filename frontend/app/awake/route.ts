import { API_BASE } from '@/lib/api';

export const dynamic = 'force-dynamic';

/** Pinged on a timer so neither server goes to sleep between card taps. */
export async function GET() {
  const api = await fetch(`${API_BASE}/health`, { cache: 'no-store' }).then((r) => r.ok, () => false);
  return Response.json({ web: true, api });
}
