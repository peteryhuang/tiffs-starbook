import { env } from 'cloudflare:workers';
// @ts-ignore plain JavaScript domain module
import { initialState, transition } from '../../../lib/starbook.mjs';
// @ts-ignore plain JavaScript preview-data cleanup
import { removeSampleData } from '../../../lib/sample-data.mjs';
export const dynamic = 'force-dynamic';
const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
async function context(request: Request) {
  const db = env.DB!;
  await db.prepare('INSERT OR IGNORE INTO starbook (id, version, data) VALUES (1, 0, ?)').bind(JSON.stringify(initialState())).run();
  let row!: {version: number; data: string};
  let state: any;
  for (let attempt=0; attempt<8; attempt++) {
    row = (await db.prepare('SELECT version, data FROM starbook WHERE id=1').first<{version: number; data: string}>())!;
    state = JSON.parse(row.data);
    if (state.sampleDataVersion === 2) break;
    const next = removeSampleData(state);
    const result = await db.prepare('UPDATE starbook SET data=?, version=version+1 WHERE id=1 AND version=?').bind(JSON.stringify(next), row.version).run();
    if (result.meta.changes === 1) { state = next; row = { version: row.version+1, data: JSON.stringify(next) }; break; }
    if (attempt===7) throw new Error('The book is busy. Please try again.');
  }
  const role = new URL(request.url).searchParams.get('view') === 'peter' ? 'admin' : 'recipient';
  return { db, row: row!, state, role };
}
function visible(state: any, role: string) { const { requests, ...rest } = state; return { ...rest, role }; }
export async function GET(request: Request) {
  try { const c = await context(request); return json(visible(c.state, c.role)); }
  catch(e) { return json({error: (e as Error).message}, 403); }
}
export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({error: 'Invalid request origin.'}, 403);
  try {
    const raw = await request.text(); if (raw.length > 8000) return json({error:'Request too large.'},413);
    const action = JSON.parse(raw);
    for (let attempt=0; attempt<8; attempt++) {
      const c = await context(request);
      const next = transition(c.state, action, c.role);
      const result = await c.db.prepare('UPDATE starbook SET data=?, version=version+1 WHERE id=1 AND version=?').bind(JSON.stringify(next), c.row.version).run();
      if (result.meta.changes === 1) return json(visible(next, c.role));
    }
    return json({error:'Someone else just updated the book. Please try again.'},409);
  } catch(e) { return json({error:(e as Error).message},400); }
}
