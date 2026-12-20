import type { Router } from '../../../shared/src/router';
import { ok, notFound, created, badRequest, paginated } from '../../../shared/src/response';
import { parsePagination } from '../../../shared/src/validate';
import { query, queryOne } from '../../../shared/src/db';
import type { WorldviewEnv } from '../env';
import { PeopleRepo } from '../repositories/people.repo';
import { dual } from './prefix';
import { linkify } from './big-questions';

export function peopleRoutes(router: Router<WorldviewEnv>) {

  const list = async (req: Request, env: WorldviewEnv) => {
    const url = new URL(req.url);
    return paginated(await new PeopleRepo(env.DB_WV).list({
      tradition_id: url.searchParams.get('tradition'),
      person_type:  url.searchParams.get('person_type'),
      visibility:   url.searchParams.get('visibility'),
      // Thinkers reads every person on file in one answer; the default cap of 100 would cut it off as people grow.
      ...parsePagination(url, { maxPerPage: 1000 }),
    }));
  };

  const detail = async (_req: Request, env: WorldviewEnv, { id }: Record<string, string>) => {
    const repo = new PeopleRepo(env.DB_WV);
    const person = await repo.findById(id) ?? await repo.findBySlug(id);
    if (!person) return notFound(`person ${id}`);
    const [aliases, relations] = await Promise.all([
      repo.aliases(person.id),
      repo.relations(person.id),
    ]);

    const registry = person.person_ref
      ? await queryOne<Record<string, unknown>>(
          env.DB_WV, `SELECT * FROM core_person WHERE id = ?`, [person.person_ref])
      : null;
    return ok({ person, registry, aliases, relations });
  };

  dual(router, 'get', '/people', list);
  dual(router, 'get', '/people/:id', detail);

  // One person as the one reader reads it (owner 2026-12-19: an author in the Greek arc, linked from a Research question):
  // the bio, the fragments or works kept for them, each passage in our own texts a link, then where we use them.
  // meta_json: fragments [{dk, gist, in, checked, en?, en_by?}] (en = a public-domain English rendering), read_online [{title, url, note}], (`in` = passage ids, comma-separated, or the book that keeps it),
  // used_in [{ref, title}] (a Research note in km_content, opened in the same reader).
  dual(router, 'get', '/reader/person/:id', async (_req, env, { id }) => {
    const repo = new PeopleRepo(env.DB_WV);
    const p = await repo.findById(id) ?? await repo.findBySlug(id);
    if (!p) return notFound(`person ${id}`);
    const tradition = p.tradition_id
      ? await queryOne<{ title: string }>(env.DB_WV, `SELECT title FROM wv_traditions WHERE id = ?`, [p.tradition_id]) : null;
    let meta: { fragments?: { dk: string; gist: string; in: string; checked?: boolean; en?: string; en_by?: string }[];
                read_online?: { title: string; url: string; note?: string }[];
                used_in?: (string | { ref: string; title?: string })[]; greek_name?: string } = {};
    try { meta = JSON.parse((p.meta_json as string | null) ?? '{}'); } catch { /* no meta */ }
    const parts: string[] = [];
    if (p.bio_md?.trim()) parts.push(p.bio_md.trim());
    const frags = meta.fragments ?? [];
    if (frags.length) {
      const ours = frags.filter((f) => f.checked);
      const elsewhere = frags.filter((f) => !f.checked);
      const line = (f: { dk: string; gist: string; in: string; en?: string; en_by?: string }, linked: boolean) => {
        const where = linked
          ? f.in.split(/,\s*/).map((x, i, all) => {
              const ref = i === 0 ? x : `${all[0]!.split(':')[0]}:${x}`;          // "…:7.49, 7.110" → two passages
              return `[[${ref.trim()}|${ref.split(':').pop()}]]`;
            }).join(' · ')
          : f.in;
        return `- **${f.dk}** · ${f.en ? `“${f.en}”${f.en_by ? ` (${f.en_by})` : ''}` : f.gist} · ${where}`;
      };
      if (ours.length) parts.push(`## In our texts\n\n${ours.map((f) => line(f, true)).join('\n')}`);
      if (elsewhere.length) parts.push(`## Kept elsewhere, not yet in our texts\n\n${elsewhere.map((f) => line(f, false)).join('\n')}`);
    }
    // Videos about them: every clip whose meta names this person, the lecture before the popular film, each clip
    // played in place (```track) with its script as cues, the book passages it rests on, and what to be careful of.
    const clips = await query<{ id: string; title: string; page_start: number; page_end: number; source_title: string;
      source_meta: string | null; meta_json: string | null }>(env.DB_WV,
      `SELECT u.id, u.title, u.page_start, u.page_end, s.title AS source_title, s.meta_json AS source_meta, u.meta_json
         FROM wv_source_units u JOIN wv_sources s ON s.id = u.source_id
        WHERE u.unit_type = 'clip' AND json_extract(u.meta_json, '$.person') = ?
        ORDER BY json_extract(s.meta_json, '$.literature') = 'popular', s.id, u.unit_index`, [p.id]);
    if (clips.length) {
      const out: string[] = ['## Videos'];
      let at = '';
      for (const c of clips) {
        let m: { youtube?: string; use?: string; careful?: string; cues?: [number, string][]; talk_block?: string;
                 books?: { dk: string; en?: string; en_by?: string; passage?: string; where?: string }[] } = {};
        let sm: { creator?: string; kind?: string; reliability?: string; date?: string; corpus_id?: string } = {};
        try { m = JSON.parse(c.meta_json ?? '{}'); sm = JSON.parse(c.source_meta ?? '{}'); } catch { /* bare clip */ }
        if (!m.youtube) continue;
        if (c.source_title !== at) {
          at = c.source_title;
          out.push(`### ${c.source_title}\n\n${[sm.creator, sm.kind, sm.date?.slice(0, 4)].filter(Boolean).join(' · ')}${sm.reliability ? `\n\n*${sm.reliability}*` : ''}`
            // the whole video as a talk: its player over the script that follows it, as every Worldview talk plays
            + (sm.corpus_id ? `\n\n[[${sm.corpus_id}|▶ Listen to the whole talk, with its script]]` : ''));
        }
        const track = { youtube: m.youtube, start: c.page_start, end: c.page_end, seconds: c.page_end - c.page_start, label: c.title, lang: 'en' };
        const lines = [`**${c.title}**`, m.use ?? '', '```track\n' + JSON.stringify(track) + '\n```',
          (m.cues ?? []).map(([o, t]) => `::cue[${Number(o).toFixed(1)}] ${t}`).join('\n')];
        if (m.talk_block) lines.push(`[[${m.talk_block}|▶ Play from here in the talk]]`);
        if (m.careful) lines.push(`> **Be careful:** ${m.careful}`);
        if (m.books?.length) {
          lines.push(`**In the books**\n\n${m.books.map((b) => `- **${b.dk}** · ${b.en ? `“${b.en}”${b.en_by ? ` (${b.en_by})` : ''}` : ''} · ${b.passage ? `[[${b.passage}|${b.where ?? b.passage}]]` : (b.where ?? '')}`).join('\n')}`);
        }
        out.push(lines.filter(Boolean).join('\n\n'));
      }
      if (out.length > 1) parts.push(out.join('\n\n'));
    }
    if (meta.read_online?.length) {
      parts.push(`## Read in English\n\n${meta.read_online.map((r) => `- [${r.title}](${r.url})${r.note ? ` · ${r.note}` : ''}`).join('\n')}`);
    }
    const used = (meta.used_in ?? []).map((u) => typeof u === 'string' ? { ref: u, title: u } : u);
    if (used.length) {
      parts.push(`## Used in Research\n\n${used.map((u) =>
        `::door[${u.title ?? u.ref}](com.kmaps.app://reader/cm/research/note/${encodeURIComponent(u.ref)})`).join('\n\n')}`);
    }
    const { text } = await linkify(env, parts.join('\n\n'), new Map());
    const years = (y: unknown) => typeof y === 'number' ? (y < 0 ? `${-y} BC` : `${y}`) : null;
    const span = [years(p.birth_year), years(p.death_year)].filter(Boolean).join(' – ');
    return ok({
      docId: p.id, slug: p.slug, title: p.name, titleAr: p.name_ar ?? null,
      kicker: ['People', ...(tradition ? [tradition.title] : [])].join(' › '),
      badge: p.person_type ? p.person_type.replace(/\b\w/g, (c: string) => c.toUpperCase()) : null,
      facts: [meta.greek_name, p.era, span ? `c. ${span}` : null, p.nationality, p.affiliation].filter(Boolean) as string[],
      tags: [], minutes: Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200)), body: text,
    });
  });

  router.get('/wv/thinkers', list);
  router.get('/wv/thinkers/:id', detail);

  dual(router, 'post', '/people', async (req, env) => {
    const b = await req.json() as Record<string, unknown>;
    if (!b.slug || !b.name) return badRequest('slug and name required');
    return created(await new PeopleRepo(env.DB_WV).create({
      slug: String(b.slug),
      name: String(b.name),
      name_ar:      (b.name_ar as string | null) ?? null,
      person_type:  b.person_type ? String(b.person_type) : undefined,
      tradition_id: (b.tradition_id as string | null) ?? null,
      era:          (b.era as string | null) ?? null,
      birth_year:   typeof b.birth_year === 'number' ? b.birth_year : null,
      death_year:   typeof b.death_year === 'number' ? b.death_year : null,
      bio_md:       (b.bio_md as string | null) ?? null,
    }));
  });
}
