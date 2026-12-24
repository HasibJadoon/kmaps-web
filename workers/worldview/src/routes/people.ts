import type { Router } from '../../../shared/src/router';
import { ok, notFound, created, badRequest, paginated } from '../../../shared/src/response';
import { parsePagination } from '../../../shared/src/validate';
import { query, queryOne } from '../../../shared/src/db';
import type { WorldviewEnv } from '../env';
import { PeopleRepo } from '../repositories/people.repo';
import { dual } from './prefix';
import { linkify } from './big-questions';
import { memo } from '../cache';
import { thinkerLenses, thinkerCard, type ThinkerRow } from '../lib/thinker-lenses';
import { personWorks, foldTitle, type WorkNote, type LibrarySource } from '../lib/person-works';
import { SourceRepo } from '../repositories/source.repo';
import { withSourceTypeLabel } from '../lib/value-labels';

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

  // The Thinkers as shelves, a slice at a time (as the Library): GET /thinkers the shelves only — by century, by
  // domain — with counts and a preview; /thinkers/shelf?lens=&key= a shelf's people; /thinkers/search?q= on the
  // server. Built once per version of the store (memo), each answer kept again by URL and on the phone.
  const built = (env: WorldviewEnv) => memo(env, 'store', 'thinkers:built:v3', async () => {
    const rows = await query<ThinkerRow>(env.DB_WV,
      `SELECT id, name, name_ar, person_type, birth_year, death_year, nationality, bio_md, era,
              json_extract(meta_json, '$.century') AS century, json_extract(meta_json, '$.domains') AS domains FROM wv_people`);
    return { people: rows.map(thinkerCard), lenses: thinkerLenses(rows) };
  });
  const fold = (t: unknown) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f\u02bf\u02be'’]/g, '').toLowerCase();

  dual(router, 'get', '/thinkers', async (_req, env) => {
    const b = await built(env);
    return ok({ total: b.people.length, lenses: b.lenses.map((l) => ({ ...l, groups: l.groups.map(({ idx: _i, ...g }) => g) })) });
  });

  dual(router, 'get', '/thinkers/shelf', async (req, env) => {
    const url = new URL(req.url);
    const b = await built(env);
    const lens = b.lenses.find((l) => l.key === url.searchParams.get('lens'));
    const shelf = lens?.groups.find((g) => g.key === url.searchParams.get('key'));
    if (!lens || !shelf) return notFound('thinkers shelf');
    const { idx, ...card } = shelf;
    return ok({ lens: { key: lens.key, title: lens.title }, shelf: card, people: idx.map((i) => b.people[i]) });
  });

  // One person on one page: who they were (the biography as written), then every work they wrote — the library's
  // copies open, the rest named with their year and what they are — and whether the reader holds more (fragments,
  // videos, readings) behind a door.
  dual(router, 'get', '/thinkers/person/:id', async (_req, env, { id }) => {
    const repo = new PeopleRepo(env.DB_WV);
    const p = await repo.findById(id) ?? await repo.findBySlug(id);
    if (!p) return notFound(`person ${id}`);
    const row = p as unknown as ThinkerRow & { person_ref?: string | null; meta_json?: string | null; tradition_id?: string | null; era?: string | null; affiliation?: string | null };
    let meta: { works?: WorkNote[]; key_works?: string[]; fragments?: unknown[]; read_online?: unknown[]; used_in?: unknown[] } = {};
    try { meta = JSON.parse(row.meta_json ?? '{}'); } catch { /* no meta */ }
    const tradition = row.tradition_id
      ? await queryOne<{ title: string }>(env.DB_WV, `SELECT title FROM wv_traditions WHERE id = ?`, [row.tradition_id]) : null;
    const name = foldTitle(row.name);
    // a work made by several (Sykes and Picot, a host and a guest) names each in meta.people
    const shared = new Set((await query<{ id: string }>(env.DB_WV,
      `SELECT s.id FROM wv_sources s, json_each(s.meta_json, '$.people') j
        WHERE json_type(s.meta_json, '$.people') = 'array' AND json_extract(j.value, '$.id') = ?`, [row.id])).map((r) => r.id));
    const held = (await new SourceRepo(env.DB_WV).libraryIndex())
      .filter((s) => shared.has(s.id) || (s.person_ref && (s.person_ref === row.id || s.person_ref === row.person_ref))
                  || (!!name && foldTitle((s as { author?: string | null }).author) === name))
      .map((s) => withSourceTypeLabel(s) as unknown as LibrarySource);
    const notes: WorkNote[] = meta.works?.length ? meta.works : (meta.key_works ?? []).map((t) => ({ title: t }));
    const works = personWorks(notes, held);
    // Their texts in the arcs (meta.person on the arc text): each opens in the reader — the video with its script,
    // the book at its first part. One the library also holds opens there from its library tile.
    const ref = row.person_ref ?? row.id;
    const arcTexts = await query<{ title: string; date_range: string | null; source_id: string | null; unit: string | null; kind: string | null }>(env.DB_WV,
      `SELECT c.title, c.date_range, json_extract(c.meta_json, '$.wv_source_id') AS source_id,
              COALESCE(json_extract(c.meta_json, '$.kind'),
                (SELECT CASE s.source_type WHEN 'video' THEN 'Video' WHEN 'podcast' THEN 'Podcast' END FROM wv_sources s
                  WHERE s.id = json_extract(c.meta_json, '$.wv_source_id'))) AS kind,
              (SELECT u.id FROM wv_corpus_units u WHERE u.corpus_id = c.id ORDER BY u.unit_index LIMIT 1) AS unit
         FROM wv_scriptural_corpora c
        WHERE json_extract(c.meta_json, '$.person') IN (?, ?)
           OR (json_type(c.meta_json, '$.people') = 'array' AND EXISTS (SELECT 1 FROM json_each(c.meta_json, '$.people') j
                WHERE json_extract(j.value, '$.id') = ?))
        ORDER BY c.date_range, c.title`, [ref, row.id, row.id]);
    for (const t of arcTexts) {
      if (!t.unit) continue;
      const same = t.source_id ? works.find((w) => w.source?.id === t.source_id) : undefined;
      if (same) { same.reader_unit = t.unit; continue; }
      // "c. 371 BCE" → -371, "-360" → -360, "1689" → 1689
      const ym = String(t.date_range ?? '').match(/(-?)(\d{1,4})\s*(BCE|BC)?/);
      const y = ym ? (ym[1] || ym[3] ? -Number(ym[2]) : Number(ym[2])) : NaN;
      // "Plato, Republic" → "Republic": the person is already the page
      const title = t.title.replace(new RegExp(`^${row.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')},\\s*`), '');
      works.push({ title, title_ar: null, year: Number.isFinite(y) ? y : null,
        year_label: t.date_range ?? null, kind: t.kind ?? 'arc text', note: null, source: null, reader_unit: t.unit });
    }
    works.sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity));   // oldest first, the undated last
    // Everything else kept on them, each its own tile (owner 2026-12-20: "each work has its own tile — video, podcast —
    // each separate, not on one document"): every video clip, every fragment, every reading online, every Research
    // note. A tile carries the link that opens it — a passage or talk in the app, a page on the web.
    const m2 = meta as typeof meta & { fragments?: { dk: string; gist: string; in: string; checked?: boolean; en?: string; en_by?: string }[];
      read_online?: { title: string; url: string; note?: string }[]; used_in?: (string | { ref: string; title?: string })[] };
    const clipRows = await query<{ title: string; page_start: number; page_end: number; source_id: string; source_title: string; source_meta: string | null; meta_json: string | null; reader: string | null }>(env.DB_WV,
      `SELECT u.title, u.page_start, u.page_end, s.id AS source_id, s.title AS source_title, s.meta_json AS source_meta, u.meta_json,
              (SELECT cu.id FROM wv_corpus_units cu JOIN wv_scriptural_corpora c ON c.id = cu.corpus_id
                WHERE json_extract(c.meta_json, '$.wv_source_id') = s.id ORDER BY cu.unit_index LIMIT 1) AS reader
         FROM wv_source_units u JOIN wv_sources s ON s.id = u.source_id
        WHERE u.unit_type = 'clip' AND json_extract(u.meta_json, '$.person') = ?
        ORDER BY json_extract(s.meta_json, '$.literature') = 'popular', s.id, u.unit_index`, [row.id]);
    type Tile = { kind: string; kind_label: string; icon: string; title: string; line: string | null; ref: string | null; url: string | null };
    const tiles: Tile[] = [];
    // a video is one source, however many clips of it speak of them (owner 2026-12-20: "don't show clips here,
    // it's one source"): one tile per video, opening where it lives — its video and script, else on YouTube
    const videos = new Map<string, { c: (typeof clipRows)[number]; n: number; yt: string | null }>();
    for (const c of clipRows) {
      let cm: { youtube?: string } = {};
      try { cm = JSON.parse(c.meta_json ?? '{}'); } catch { /* bare clip */ }
      const v = videos.get(c.source_id);
      if (v) v.n += 1; else videos.set(c.source_id, { c, n: 1, yt: cm.youtube ?? null });
    }
    for (const { c, n, yt } of videos.values()) {
      let sm: { creator?: string; video_id?: string } = {};
      try { sm = JSON.parse(c.source_meta ?? '{}'); } catch { /* bare source */ }
      const said = [sm.creator, n > 1 ? `${n} clips on them` : '1 clip on them'].filter(Boolean).join(' · ');
      // already a work: it says how often it speaks of them; else it joins the works as one video, opening its script
      const known = works.find((w) => w.source?.id === c.source_id || (c.reader && w.reader_unit === c.reader));
      if (known) { known.note ??= said; continue; }
      if (c.reader) { works.push({ title: c.source_title, title_ar: null, year: null, year_label: null, kind: 'Video', note: said,
        source: null, reader_unit: c.reader }); continue; }
      const id = yt ?? sm.video_id;
      tiles.push({ kind: 'video', kind_label: 'Video', icon: 'play.rectangle.fill', title: c.source_title,
        line: [sm.creator, n > 1 ? `${n} clips on them` : '1 clip on them'].filter(Boolean).join(' · '), ref: null,
        url: c.reader ? `com.kmaps.app://wv/unit/${c.reader}` : id ? `https://www.youtube.com/watch?v=${id}` : null });
    }
    for (const f of m2.fragments ?? []) {
      const first = f.checked ? f.in.split(/,\s*/)[0]?.trim() : null;
      tiles.push({ kind: 'fragment', kind_label: 'Fragment', icon: 'quote.opening', title: f.dk,
        line: f.en ? `“${f.en}”${f.en_by ? ` (${f.en_by})` : ''}` : f.gist, ref: first || null, url: null });
    }
    for (const r of m2.read_online ?? []) {
      tiles.push({ kind: 'reading', kind_label: 'Read online', icon: 'safari', title: r.title, line: r.note ?? null, ref: null, url: r.url });
    }
    // Projects: each Research card that uses them, opening that card, its episode named under it
    const projects = (m2.used_in ?? []).map((u) => {
      const it = typeof u === 'string' ? { ref: u, title: u, project: null } : u as { ref: string; title?: string; project?: string | null };
      return { kind: 'research', kind_label: 'Research', icon: 'magnifyingglass', title: it.title ?? it.ref, line: it.project ?? null,
        url: `com.kmaps.app://reader/cm/research/note/${encodeURIComponent(it.ref)}` };
    });
    // a passage ref becomes the app's own link (the talk or book opened at that passage), found the way the reader finds it
    const refs = tiles.filter((t) => t.ref);
    if (refs.length) {
      const { text } = await linkify(env, refs.map((t) => `[[${t.ref}|x]]`).join('\n'), new Map());
      text.split('\n').forEach((line, i) => {
        const hit = line.match(/\]\((com\.kmaps\.app:\/\/[^)]+)\)/);
        if (hit && refs[i]) refs[i].url = hit[1];
      });
    }
    const isVideo = (w: (typeof works)[number]) => /^(video|podcast|lecture)/i.test(w.kind ?? '')
      || ['video', 'podcast'].includes(String((w.source as { source_type?: string } | null)?.source_type ?? ''));
    works.sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity));
    const extras = tiles.map(({ ref: _r, ...t }) => t);   // a fragment not yet in our texts still has its tile, unlinked
    return ok({
      person: { ...thinkerCard(row), tradition: tradition?.title ?? null, era: row.era ?? null, affiliation: row.affiliation ?? null },
      // passage links ([[ref|DL 9.18]]) read as their label on this page; the reader behind the door keeps them live
      bio: row.bio_md?.trim().replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2').replace(/\[\[([^\]]+)\]\]/g, (_m, r: string) => r.split(':').pop() ?? r) || null,
      works, works_held: works.filter((w) => w.source || w.reader_unit).length,
      // sections, one tile per work (owner 2026-12-20): what the library holds that is read, then every video (one tile
      // each, however many clips speak of them), then each work not in the library, named
      work_groups: [
        { key: 'held', title: 'In the library', line: 'Each one opens — books and texts', works: works.filter((w) => (w.source || w.reader_unit) && !isVideo(w)) },
        { key: 'videos', title: 'Videos', line: 'Each video once — its talk and script', works: works.filter((w) => (w.source || w.reader_unit) && isVideo(w)) },
        { key: 'named', title: 'Not in the library', line: 'Named from the record of their life', works: works.filter((w) => !w.source && !w.reader_unit) },
      ].filter((g) => g.works.length)
       // each tile its own sign: a video plays, a held work opens, a named one is only named
       .map((g) => ({ ...g, works: g.works.map((w) => ({ ...w,
         icon: isVideo(w) ? 'play.rectangle.fill' : w.source || w.reader_unit ? 'books.vertical.fill' : 'book.closed' })) })),
      extras,
      projects,
    });
  });

  dual(router, 'get', '/thinkers/search', async (req, env) => {
    const q = fold(new URL(req.url).searchParams.get('q')).trim();
    if (!q) return ok({ total: 0, people: [] });
    const b = await built(env);
    const hits = b.people.filter((p) => [p.name, p.name_ar, p.kind, p.place, p.years].some((x) => fold(x).includes(q)));
    return ok({ total: hits.length, people: hits });
  });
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
