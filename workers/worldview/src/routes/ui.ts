import type { Router } from '../../../shared/src/router';
import { ok } from '../../../shared/src/response';
import { query } from '../../../shared/src/db';
import type { WorldviewEnv } from '../env';
import { dual } from './prefix';

// ── The screens' own words and settings (GET /ui) ─────────────────────────────
// The app holds no English of its own for Worldview: every heading, button, empty state and count phrase a screen
// draws is a row here, one per screen, in wv_renderer_presets (renderer_type 'screen', slug 'ui.<screen>'):
//
//   config_json = { "labels": { "<key>": "<words, with {n}-style slots>" }, "config": { … the screen's settings … } }
//
// The answer is a flat list of { key, text }, a screen's settings under the same "<screen>.<key>" names as its words
// (a list, not an object: the app's decoder would camel-case object keys):
//
//   { "entries": [ { "key": "atlas.search", "text": "Search the Atlas" }, { "key": "lens.surah", "text": "30" }, … ] }
//
// Words that belong to a row of data (a room's title, an arc's labels) stay with that row; these are only the
// screen's furniture. Cached whole (cache.ts, family 'ui'); the app keeps it on the device and reads it at once.

interface Row { slug: string; config_json: string }

export function uiRoutes(router: Router<WorldviewEnv>) {
  dual(router, 'get', '/ui', async (_req, env) => {
    const rows = await query<Row>(env.DB_WV,
      `SELECT slug, config_json FROM wv_renderer_presets WHERE renderer_type = 'screen' ORDER BY slug`);
    const entries: Array<{ key: string; text: string }> = [];
    for (const r of rows) {
      const screen = r.slug.replace(/^ui\./, '');
      let c: { labels?: Record<string, unknown>; config?: Record<string, unknown> } = {};
      try { c = JSON.parse(r.config_json); } catch { continue; }
      for (const part of [c.labels, c.config])
        for (const [k, v] of Object.entries(part ?? {}))
          entries.push({ key: `${screen}.${k}`, text: typeof v === 'string' ? v : JSON.stringify(v) });
    }
    return ok({ entries });
  });
}
